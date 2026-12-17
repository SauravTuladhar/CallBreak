/**
 * Central Game State for Callbreak
 * Manages phases, turns, hands, tricks, history for undo/redo
 */
import { Deck } from './Deck.js';
import { Card } from './Card.js';
import { BiddingManager } from './Bidding.js';
import { Scoring, Statistics } from './Scoring.js';
import { PHASES, getValidPlays, evaluateTrick, checkGameOver } from './Rules.js';
import { EventEmitter } from '../utils/EventEmitter.js';

export class GameState extends EventEmitter {
  constructor(options = {}) {
    super();
    this.targetScore = options.targetScore || 51;
    this.players = options.players || ['You', 'East', 'Opponent (Top)', 'West']; // 0=bottom, 1=right, 2=top, 3=left
    this.isSinglePlayer = options.isSinglePlayer !== false;
    this.aiDifficulties = options.aiDifficulties || { 1: 'medium', 2: 'medium', 3: 'medium' };

    // Core state
    this.phase = PHASES.LOBBY;
    this.dealerIndex = 0;
    this.currentPlayer = 0; // Whose turn to act
    this.trickLeader = 0;   // Who led current trick

    // Cards
    this.hands = [[], [], [], []];        // Current hands
    this.currentTrick = [];               // Cards played in current trick
    this.trickHistory = [];               // Completed tricks this round
    this.playedCards = [];                // All cards played this round (for AI)

    // Bidding & scoring
    this.bidding = new BiddingManager();
    this.scoring = new Scoring(this.targetScore);
    this.statistics = [new Statistics(), new Statistics(), new Statistics(), new Statistics()];

    // History for undo/redo (single-player only)
    this.history = [];
    this.historyIndex = -1;
    this.maxHistory = 50;

    // Round tracking
    this.roundNumber = 0;
    this.tricksWon = [0, 0, 0, 0]; // Tricks won this round per player
  }

  // ========== Phase Management ==========

  startNewGame() {
    this.dealerIndex = Math.floor(Math.random() * 4);
    this.roundNumber = 0;
    this.scoring.reset();
    this.statistics.forEach(s => {
      s.gamesPlayed = 0; s.gamesWon = 0; s.totalRounds = 0;
      s.bidAccuracy = []; s.tricksWon = 0; s.nilAttempts = 0; s.nilSuccesses = 0;
    });
    this._startNewRound();
  }

  _startNewRound() {
    this.roundNumber++;
    this.phase = PHASES.DEALING;
    this.tricksWon = [0, 0, 0, 0];
    this.trickHistory = [];
    this.playedCards = [];
    this.currentTrick = [];

    // Create and shuffle deck
    const deck = Deck.newShuffled();
    this.hands = deck.deal(4, 13);

    this.emit('deal', { hands: this.hands.map(h => h.map(c => c.id)) });

    // Start bidding after brief delay (simulate dealing animation)
    setTimeout(() => {
      this._startBidding();
    }, 500);
  }

  _startBidding() {
    this.phase = PHASES.BIDDING;
    this.bidding.startNewRound(this.dealerIndex);
    this.currentPlayer = this.bidding.getCurrentBidder();
    this.emit('biddingStart', { currentBidder: this.currentPlayer, bids: this.bidding.getBids() });
  }

  _startPlay() {
    this.phase = PHASES.PLAYING;
    this.trickLeader = this.bidding.getOriginalBidOrder()[0]; // First bidder leads first trick
    this.currentPlayer = this.trickLeader;
    this.emit('playStart', { leader: this.trickLeader, hands: this.hands.map(h => h.map(c => c.id)) });
  }

  // ========== Actions ==========

  /**
   * Place a bid
   */
  bid(bid) {
    if (this.phase !== PHASES.BIDDING) return { success: false, reason: 'Not in bidding phase' };
    if (this.currentPlayer !== this.bidding.getCurrentBidder()) return { success: false, reason: 'Not your turn to bid' };

    this._saveState();
    const result = this.bidding.placeBid(bid);

    if (result.success) {
      this.emit('bidPlaced', { player: this.currentPlayer, bid, bids: this.bidding.getBids() });

      if (this.bidding.isComplete()) {
        // All bids placed, start play
        setTimeout(() => this._startPlay(), 500);
      } else {
        this.currentPlayer = result.nextBidder;
        this.emit('turnChange', { player: this.currentPlayer, phase: this.phase });
      }
    }

    return result;
  }

  /**
   * Play a card
   */
  playCard(cardId) {
    if (this.phase !== PHASES.PLAYING) return { success: false, reason: 'Not in play phase' };
    // In a real multiplayer game, you'd check if the requesting player matches currentPlayer
    // For single-player, we trust the UI only allows human to play on their turn

    const card = Card.fromId(cardId);
    const hand = this.hands[this.currentPlayer];
    const cardIndex = hand.findIndex(c => c.equals(card));

    if (cardIndex === -1) return { success: false, reason: 'Card not in hand' };

    // Validate play
    const ledSuit = this.currentTrick.length > 0 ? this.currentTrick[0].suit : null;
    const validPlays = getValidPlays(hand, this.currentTrick, ledSuit);
    if (!validPlays.some(c => c.equals(card))) {
      return { success: false, reason: 'Must follow suit' };
    }

    this._saveState();

    // Remove from hand, add to trick
    hand.splice(cardIndex, 1);
    this.currentTrick.push(card);
    this.playedCards.push({ card, player: this.currentPlayer });

    this.emit('cardPlayed', {
      player: this.currentPlayer,
      card: card.toShortString(),
      cardId,
      trick: this.currentTrick.map(c => c.toShortString()),
      handCount: hand.length
    });

    if (this.currentTrick.length === 4) {
      // Trick complete
      this._completeTrick();
    } else {
      // Next player
      this.currentPlayer = (this.currentPlayer + 1) % 4;
      this.emit('turnChange', { player: this.currentPlayer, phase: this.phase });
    }

    return { success: true };
  }

  _completeTrick() {
    this.phase = PHASES.TRICK_END;
    const winner = evaluateTrick(this.currentTrick, this.trickLeader);
    this.tricksWon[winner]++;
    this.trickHistory.push({
      cards: this.currentTrick.map(c => c.toShortString()),
      leader: this.trickLeader,
      winner
    });

    this.emit('trickComplete', {
      winner,
      trick: this.currentTrick.map(c => c.toShortString()),
      tricksWon: [...this.tricksWon]
    });

    // Clear trick, winner leads next
    this.currentTrick = [];
    this.trickLeader = winner;
    this.currentPlayer = winner;

    // Check if round over
    if (this.hands[0].length === 0) {
      setTimeout(() => this._endRound(), 1000);
    } else {
      this.phase = PHASES.PLAYING;
      setTimeout(() => this.emit('turnChange', { player: this.currentPlayer, phase: this.phase }), 800);
    }
  }

  _endRound() {
    this.phase = PHASES.ROUND_END;

    const bids = this.bidding.getBids();
    const result = this.scoring.processRound(bids, this.tricksWon);

    // Record statistics
    for (let i = 0; i < 4; i++) {
      this.statistics[i].recordRound(bids[i], this.tricksWon[i]);
    }

    this.emit('roundEnd', {
      bids,
      tricksWon: [...this.tricksWon],
      scores: result,
      statistics: this.statistics.map(s => s.toJSON())
    });

    if (result.gameOver) {
      // Game over - individual winner
      for (let i = 0; i < 4; i++) {
        this.statistics[i].recordGame(i === result.winner);
      }
      this.phase = PHASES.GAME_OVER;
      this.emit('gameOver', { winner: result.winner, finalScores: this.scoring.getScores() });
    } else {
      // Next round
      this.dealerIndex = (this.dealerIndex + 1) % 4;
      setTimeout(() => this._startNewRound(), 2000);
    }
  }

  // ========== Undo/Redo ==========

  _saveState() {
    if (!this.isSinglePlayer) return;
    if (this.phase === PHASES.BIDDING || this.phase === PHASES.PLAYING) {
      const snapshot = this.toJSON();
      this.history = this.history.slice(0, this.historyIndex + 1);
      this.history.push(snapshot);
      if (this.history.length > this.maxHistory) this.history.shift();
      else this.historyIndex++;
    }
  }

  undo() {
    if (!this.isSinglePlayer || this.historyIndex < 0) return false;
    const state = this.history[this.historyIndex];
    this._loadState(state);
    this.historyIndex--;
    this.emit('undo', { phase: this.phase });
    return true;
  }

  redo() {
    if (!this.isSinglePlayer || this.historyIndex >= this.history.length - 1) return false;
    this.historyIndex++;
    const state = this.history[this.historyIndex];
    this._loadState(state);
    this.emit('redo', { phase: this.phase });
    return true;
  }

  canUndo() { return this.isSinglePlayer && this.historyIndex >= 0; }
  canRedo() { return this.isSinglePlayer && this.historyIndex < this.history.length - 1; }

  // ========== Serialization ==========

  toJSON() {
    return {
      phase: this.phase,
      dealerIndex: this.dealerIndex,
      currentPlayer: this.currentPlayer,
      trickLeader: this.trickLeader,
      hands: this.hands.map(h => h.map(c => c.id)),
      currentTrick: this.currentTrick.map(c => c.id),
      trickHistory: this.trickHistory,
      playedCards: this.playedCards.map(p => ({ cardId: p.card.id, player: p.player })),
      bidding: this.bidding.toJSON(),
      scoring: this.scoring.toJSON(),
      statistics: this.statistics.map(s => s.toJSON()),
      roundNumber: this.roundNumber,
      tricksWon: [...this.tricksWon],
      targetScore: this.targetScore,
      isSinglePlayer: this.isSinglePlayer
    };
  }

  _loadState(data) {
    this.phase = data.phase;
    this.dealerIndex = data.dealerIndex;
    this.currentPlayer = data.currentPlayer;
    this.trickLeader = data.trickLeader;
    this.hands = data.hands.map(h => h.map(id => Card.fromId(id)));
    this.currentTrick = data.currentTrick.map(id => Card.fromId(id));
    this.trickHistory = data.trickHistory;
    this.playedCards = data.playedCards.map(p => ({ card: Card.fromId(p.cardId), player: p.player }));
    this.bidding = BiddingManager.fromJSON(data.bidding);
    this.scoring = Scoring.fromJSON(data.scoring);
    this.statistics = data.statistics.map(s => Statistics.fromJSON(s));
    this.roundNumber = data.roundNumber;
    this.tricksWon = data.tricksWon;
    this.targetScore = data.targetScore;
    this.isSinglePlayer = data.isSinglePlayer;
  }

  static fromJSON(data) {
    const game = new GameState({ targetScore: data.targetScore, isSinglePlayer: data.isSinglePlayer });
    game._loadState(data);
    return game;
  }

  // ========== AI Helpers ==========

  getValidPlaysForCurrentPlayer() {
    const hand = this.hands[this.currentPlayer];
    const ledSuit = this.currentTrick.length > 0 ? this.currentTrick[0].suit : null;
    return getValidPlays(hand, this.currentTrick, ledSuit);
  }

  getCurrentPlayerHand() { return this.hands[this.currentPlayer]; }

  getGameStateForAI() {
    return {
      phase: this.phase,
      hands: this.hands.map(h => [...h]),
      currentTrick: [...this.currentTrick],
      trickHistory: [...this.trickHistory],
      bidding: this.bidding.getBids(),
      tricksWon: [...this.tricksWon],
      currentPlayer: this.currentPlayer,
      dealerIndex: this.dealerIndex,
      playedCards: this.playedCards.map(p => ({ card: p.card, player: p.player }))
    };
  }
}

export default GameState;