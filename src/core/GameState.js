/**
 * Central Game State for Callbreak
 * Manages phases, turns, hands, tricks, history for undo/redo
 */
import { Deck } from './Deck.js';
import { Card } from './Card.js';
import { BiddingManager } from './Bidding.js';
import { Scoring, Statistics } from './Scoring.js';
import { PHASES, getValidPlays, evaluateTrick, checkGameOver, validateBid } from './Rules.js';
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

    // Concurrency protection
    this._actionLock = false;
    this._pendingTimeouts = [];

    // Listener tracking for cleanup
    this._registeredListeners = new Set();
  }

  /**
   * Validate internal state consistency
   * @returns {boolean} True if state is valid
   */
  _validateState() {
    // Check hands have correct total cards
    // playedCards includes currentTrick cards, so totalCards + playedCards.length should = 52
    const totalCards = this.hands.reduce((sum, h) => sum + h.length, 0);
    const expectedCards = 52 - this.playedCards.length;

    if (totalCards !== expectedCards && this.phase !== PHASES.LOBBY && this.phase !== PHASES.DEALING) {
      console.warn(`State validation failed: total cards ${totalCards} !== expected ${expectedCards} (played: ${this.playedCards.length})`);
      return false;
    }

    // Check currentPlayer is valid
    if (this.currentPlayer < 0 || this.currentPlayer > 3) {
      console.warn(`State validation failed: invalid currentPlayer ${this.currentPlayer}`);
      return false;
    }

    // Check trickLeader is valid
    if (this.trickLeader < 0 || this.trickLeader > 3) {
      console.warn(`State validation failed: invalid trickLeader ${this.trickLeader}`);
      return false;
    }

    // Check phase is valid
    if (!Object.values(PHASES).includes(this.phase)) {
      console.warn(`State validation failed: invalid phase ${this.phase}`);
      return false;
    }

    // Check hands are arrays
    if (!this.hands.every(h => Array.isArray(h))) {
      console.warn('State validation failed: hands not arrays');
      return false;
    }

    return true;
  }

  /**
   * Clear all pending timeouts to prevent race conditions
   */
  _clearTimeouts() {
    this._pendingTimeouts.forEach(id => clearTimeout(id));
    this._pendingTimeouts = [];
  }

  /**
   * Safe setTimeout that tracks timeout IDs for cleanup
   * @param {Function} callback
   * @param {number} delay
   * @returns {number} Timeout ID
   */
  _safeSetTimeout(callback, delay) {
    const id = setTimeout(() => {
      this._pendingTimeouts = this._pendingTimeouts.filter(t => t !== id);
      callback();
    }, delay);
    this._pendingTimeouts.push(id);
    return id;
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
    // Concurrency protection
    if (this._actionLock) return { success: false, reason: 'Action in progress' };

    // State validation
    if (this.phase !== PHASES.BIDDING) return { success: false, reason: 'Not in bidding phase' };
    if (this.currentPlayer !== this.bidding.getCurrentBidder()) return { success: false, reason: 'Not your turn to bid' };
    if (!Number.isInteger(bid) || bid < 0 || bid > 13) {
      return { success: false, reason: 'Invalid bid value (must be 0-13)' };
    }

    this._actionLock = true;
    try {
      // Validate bid against game rules
      const validation = validateBid(bid, this.bidding.getBids(), this.currentPlayer);
      if (!validation.valid) {
        return { success: false, reason: validation.reason };
      }

      this._saveState();
      const result = this.bidding.placeBid(bid);

      if (result.success) {
        this.emit('bidPlaced', { player: this.currentPlayer, bid, bids: this.bidding.getBids() });

        if (this.bidding.isComplete()) {
          // All bids placed, start play
          this._safeSetTimeout(() => this._startPlay(), 500);
        } else {
          this.currentPlayer = result.nextBidder;
          this.emit('turnChange', { player: this.currentPlayer, phase: this.phase });
        }
      }

      // Verify state consistency
      if (!this._validateState()) {
        console.error('State validation failed after bid');
      }

      return result;
    } finally {
      this._actionLock = false;
    }
  }

  /**
   * Play a card
   */
  playCard(cardId) {
    // Concurrency protection
    if (this._actionLock) return { success: false, reason: 'Action in progress' };

    // State validation
    if (this.phase !== PHASES.PLAYING) return { success: false, reason: 'Not in play phase' };
    if (this.currentPlayer < 0 || this.currentPlayer > 3) {
      return { success: false, reason: 'Invalid current player' };
    }

    let card;
    try {
      card = Card.fromId(cardId);
    } catch (e) {
      return { success: false, reason: 'Invalid card ID' };
    }

    const hand = this.hands[this.currentPlayer];
    if (!hand || !Array.isArray(hand)) {
      return { success: false, reason: 'Invalid hand state' };
    }

    const cardIndex = hand.findIndex(c => c.equals(card));

    if (cardIndex === -1) return { success: false, reason: 'Card not in hand' };

    // Validate play
    const ledSuit = this.currentTrick.length > 0 ? this.currentTrick[0].suit : null;
    const validPlays = getValidPlays(hand, this.currentTrick, ledSuit);
    if (!validPlays.some(c => c.equals(card))) {
      return { success: false, reason: 'Must follow suit' };
    }

    this._actionLock = true;
    try {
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

      // Verify state consistency
      if (!this._validateState()) {
        console.error('State validation failed after playCard');
      }

      return { success: true };
    } finally {
      this._actionLock = false;
    }
  }

  _completeTrick() {
    if (this._actionLock) return;
    this._actionLock = true;
    try {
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
        this._safeSetTimeout(() => this._endRound(), 1000);
      } else {
        this.phase = PHASES.PLAYING;
        this._safeSetTimeout(() => this.emit('turnChange', { player: this.currentPlayer, phase: this.phase }), 800);
      }
    } finally {
      this._actionLock = false;
    }
  }

  _endRound() {
    if (this._actionLock) return;
    this._actionLock = true;
    try {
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
        // Cleanup listeners at game end
        this.cleanupListeners();
      } else {
        // Next round
        this.dealerIndex = (this.dealerIndex + 1) % 4;
        this._safeSetTimeout(() => this._startNewRound(), 2000);
      }
    } finally {
      this._actionLock = false;
    }
  }

  /**
   * Clean up all resources - call when game is fully destroyed
   */
  destroy() {
    this._clearTimeouts();
    this.cleanupListeners();
    this.history = [];
    this.historyIndex = -1;
  }

  // ========== Undo/Redo ==========

  _saveState() {
    if (!this.isSinglePlayer) return;
    if (this.phase === PHASES.BIDDING || this.phase === PHASES.PLAYING) {
      const snapshot = this.toJSON();
      // Maintain history bounds
      this.history = this.history.slice(0, this.historyIndex + 1);
      this.history.push(snapshot);

      // Enforce maxHistory limit
      if (this.history.length > this.maxHistory) {
        this.history.shift();
        // Adjust historyIndex if it was at the end
        if (this.historyIndex >= this.maxHistory - 1) {
          this.historyIndex = this.maxHistory - 2;
        }
      } else {
        this.historyIndex++;
      }

      // Ensure historyIndex is always valid
      if (this.historyIndex > this.history.length - 1) {
        this.historyIndex = this.history.length - 1;
      }
      if (this.historyIndex < -1) {
        this.historyIndex = -1;
      }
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
    // Validate state before serializing
    this._validateState();

    // Validate all card IDs are within valid range
    const hands = this.hands.map(h => h.map(c => {
      if (c.id < 0 || c.id > 51) {
        console.error(`Invalid card ID during serialization: ${c.id}`);
        return 0; // Fallback to valid card ID
      }
      return c.id;
    }));

    const currentTrick = this.currentTrick.map(c => {
      if (c.id < 0 || c.id > 51) {
        console.error(`Invalid card ID during serialization: ${c.id}`);
        return 0;
      }
      return c.id;
    });

    const playedCards = this.playedCards.map(p => ({
      cardId: p.card.id < 0 || p.card.id > 51 ? 0 : p.card.id,
      player: p.player
    }));

    return {
      phase: this.phase,
      dealerIndex: this.dealerIndex,
      currentPlayer: this.currentPlayer,
      trickLeader: this.trickLeader,
      hands: hands,
      currentTrick: currentTrick,
      trickHistory: this.trickHistory,
      playedCards: playedCards,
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
    // Validate data before loading
    if (!data) {
      console.error('Cannot load null/undefined state');
      return;
    }

    // Create a deep copy to avoid mutating the original (e.g., history snapshots)
    const state = JSON.parse(JSON.stringify(data));

    // Validate phase
    if (state.phase && !Object.values(PHASES).includes(state.phase)) {
      console.warn(`Invalid phase in saved state: ${state.phase}, resetting to LOBBY`);
      state.phase = PHASES.LOBBY;
    }

    // Validate card IDs in hands
    if (state.hands) {
      state.hands = state.hands.map(h => {
        if (!Array.isArray(h)) return [];
        return h.map(id => {
          if (id < 0 || id > 51) {
            console.warn(`Invalid card ID in saved hands: ${id}, skipping`);
            return null;
          }
          try {
            return Card.fromId(id);
          } catch (e) {
            console.error(`Failed to create card from ID ${id}:`, e.message);
            return null;
          }
        }).filter(c => c !== null);
      });
    }

    // Validate card IDs in currentTrick
    if (state.currentTrick) {
      state.currentTrick = state.currentTrick.map(id => {
        if (id < 0 || id > 51) {
          console.warn(`Invalid card ID in currentTrick: ${id}, using null`);
          return null;
        }
        try {
          return Card.fromId(id);
        } catch (e) {
          console.error(`Failed to create card from ID ${id}:`, e.message);
          return null;
        }
      }).filter(c => c !== null);
    }

    // Validate trickHistory
    if (state.trickHistory && !Array.isArray(state.trickHistory)) {
      console.warn('Invalid trickHistory in saved state, resetting');
      state.trickHistory = [];
    }

    // Validate playedCards
    if (state.playedCards) {
      state.playedCards = state.playedCards.map(p => {
        if (!p || !p.cardId) return { card: null, player: p.player };
        try {
          return { card: Card.fromId(p.cardId), player: p.player };
        } catch (e) {
          console.error(`Failed to load played card from ID ${p.cardId}:`, e.message);
          return { card: null, player: p.player };
        }
      });
    }

    // Validate and load bidding
    try {
      this.bidding = BiddingManager.fromJSON(state.bidding);
    } catch (e) {
      console.error('Failed to load bidding state:', e.message);
      this.bidding = new BiddingManager();
    }

    // Validate and load scoring
    try {
      this.scoring = Scoring.fromJSON(state.scoring);
    } catch (e) {
      console.error('Failed to load scoring state:', e.message);
      this.scoring = new Scoring(this.targetScore);
    }

    // Validate and load statistics
    try {
      this.statistics = (state.statistics || []).map(s => {
        try {
          return Statistics.fromJSON(s);
        } catch (e) {
          console.error('Failed to load statistics:', e.message);
          return new Statistics();
        }
      });
      // Ensure we have exactly 4 statistics objects
      while (this.statistics.length < 4) {
        this.statistics.push(new Statistics());
      }
    } catch (e) {
      console.error('Failed to load statistics array:', e.message);
      this.statistics = [new Statistics(), new Statistics(), new Statistics(), new Statistics()];
    }

    // Validate numeric values
    this.roundNumber = (state.roundNumber !== undefined && Number.isInteger(state.roundNumber)) ? state.roundNumber : 0;
    this.tricksWon = state.tricksWon && Array.isArray(state.tricksWon) && state.tricksWon.length === 4
      ? state.tricksWon : [0, 0, 0, 0];
    this.targetScore = (state.targetScore !== undefined && Number.isInteger(state.targetScore)) ? state.targetScore : 51;
    this.isSinglePlayer = state.isSinglePlayer !== undefined ? state.isSinglePlayer : false;

    // Final state validation
    this._validateState();
  }

  static fromJSON(data) {
    if (!data) {
      console.error('Cannot fromJSON null/undefined data');
      return new GameState();
    }

    const game = new GameState({ targetScore: data.targetScore || 51, isSinglePlayer: data.isSinglePlayer !== false });
    try {
      game._loadState(data);
    } catch (e) {
      console.error('Failed to load state from JSON:', e.message);
      // Reset to a fresh state
      game.phase = PHASES.LOBBY;
      game.dealerIndex = 0;
      game.currentPlayer = 0;
      game.trickLeader = 0;
      game.hands = [[], [], [], []];
      game.currentTrick = [];
      game.trickHistory = [];
      game.playedCards = [];
      game.bidding = new BiddingManager();
      game.scoring = new Scoring(game.targetScore);
      game.statistics = [new Statistics(), new Statistics(), new Statistics(), new Statistics()];
      game.roundNumber = 0;
      game.tricksWon = [0, 0, 0, 0];
      game.targetScore = 51;
      game.isSinglePlayer = false;
    }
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