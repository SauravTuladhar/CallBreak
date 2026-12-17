/**
 * Game Board UI - Main table layout with 4 player positions
 * Positions: 0=Bottom (human), 1=Right, 2=Top, 3=Left
 */
import { EventEmitter } from '../utils/EventEmitter.js';
import { CardRenderer } from './CardRenderer.js';
import { Card } from '../core/Card.js';
import { soundManager } from '../utils/SoundManager.js';

const PLAYER_POSITIONS = ['bottom', 'right', 'top', 'left'];
const PLAYER_NAMES = ['You', 'East', 'Opponent (Top)', 'West'];

export class GameBoard extends EventEmitter {
  constructor(container, gameState, options = {}) {
    super();
    this.container = container;
    this.gameState = gameState;
    this.options = options;
    this.cardRenderer = new CardRenderer({ animationSpeed: options.animationSpeed || 1.0 });
    this.selectedCard = null;
    this.isAnimating = false;
    this.validPlayHints = new Set();

    this._createBoard();
    this._bindGameState();
  }

  _createBoard() {
    this.container.innerHTML = `
      <div class="game-board">
        <!-- Top Player (Opponent) -->
        <div class="player-area player-top" data-position="2">
          <div class="player-avatar" data-position="2">
            <span class="avatar-icon">🎯</span>
            <span class="player-turn-ring"></span>
          </div>
          <div class="player-info">
            <span class="player-name"></span>
            <div class="player-meta">
              <span class="player-score" data-label="Score">0</span>
              <span class="player-bid" data-label="Bid"></span>
            </div>
          </div>
          <div class="hand-area hand-top"></div>
          <div class="trick-area trick-top"></div>
        </div>

        <!-- Right Player -->
        <div class="player-area player-right" data-position="1">
          <div class="player-avatar" data-position="1">
            <span class="avatar-icon">🎯</span>
            <span class="player-turn-ring"></span>
          </div>
          <div class="player-info">
            <span class="player-name"></span>
            <div class="player-meta">
              <span class="player-score" data-label="Score">0</span>
              <span class="player-bid" data-label="Bid"></span>
            </div>
          </div>
          <div class="hand-area hand-right"></div>
          <div class="trick-area trick-right"></div>
        </div>

        <!-- Bottom Player (Human) -->
        <div class="player-area player-bottom" data-position="0">
          <div class="trick-area trick-bottom"></div>
          <div class="hand-area hand-bottom"></div>
          <div class="player-info">
            <span class="player-name"></span>
            <div class="player-meta">
              <span class="player-score" data-label="Score">0</span>
              <span class="player-bid" data-label="Bid"></span>
            </div>
          </div>
          <div class="player-avatar" data-position="0">
            <span class="avatar-icon">👤</span>
            <span class="player-turn-ring"></span>
          </div>
        </div>

        <!-- Left Player -->
        <div class="player-area player-left" data-position="3">
          <div class="player-avatar" data-position="3">
            <span class="avatar-icon">🛡️</span>
            <span class="player-turn-ring"></span>
          </div>
          <div class="player-info">
            <span class="player-name"></span>
            <div class="player-meta">
              <span class="player-score" data-label="Score">0</span>
              <span class="player-bid" data-label="Bid"></span>
            </div>
          </div>
          <div class="hand-area hand-left"></div>
          <div class="trick-area trick-left"></div>
        </div>

        <!-- Center Trick Area -->
        <div class="center-trick">
          <div class="trick-cards"></div>
          <div class="turn-indicator">
            <span class="turn-text"></span>
            <span class="turn-arrow"></span>
          </div>
          <div class="trump-indicator">♠ Spades are Trump</div>
        </div>

        <!-- Phase Indicator -->
        <div class="phase-indicator" role="status" aria-live="polite"></div>

        <!-- Action Buttons (Bottom) -->
        <div class="action-bar" style="display:none;">
          <button class="btn btn-secondary" id="btn-undo" title="Undo (Ctrl+U)" aria-label="Undo last move">↶ Undo</button>
          <button class="btn btn-secondary" id="btn-redo" title="Redo (Ctrl+R)" aria-label="Redo move">↷ Redo</button>
        </div>

        <!-- Valid Play Hints -->
        <div class="play-hints" role="status" aria-live="polite"></div>
      </div>
    `;

    // Cache elements
    this.elements = {
      players: {},
      centerTrick: this.container.querySelector('.trick-cards'),
      turnIndicator: this.container.querySelector('.turn-indicator'),
      turnText: this.container.querySelector('.turn-text'),
      turnArrow: this.container.querySelector('.turn-arrow'),
      phaseIndicator: this.container.querySelector('.phase-indicator'),
      actionBar: this.container.querySelector('.action-bar'),
      btnUndo: this.container.querySelector('#btn-undo'),
      btnRedo: this.container.querySelector('#btn-redo'),
      playHints: this.container.querySelector('.play-hints'),
      trumpIndicator: this.container.querySelector('.trump-indicator')
    };

    // Initialize player areas
    for (let i = 0; i < 4; i++) {
      const pos = PLAYER_POSITIONS[i];
      const area = this.container.querySelector(`.player-${pos}`);
      this.elements.players[i] = {
        area,
        avatar: area.querySelector('.player-avatar'),
        turnRing: area.querySelector('.player-turn-ring'),
        name: area.querySelector('.player-name'),
        score: area.querySelector('.player-score'),
        bid: area.querySelector('.player-bid'),
        hand: area.querySelector('.hand-area'),
        trick: area.querySelector('.trick-area')
      };
    }

    // Bind action buttons
    this.elements.btnUndo.addEventListener('click', () => this.emit('undo'));
    this.elements.btnRedo.addEventListener('click', () => this.emit('redo'));

    // Keyboard support for card selection
    this._bindKeyboardNavigation();
  }

  _bindKeyboardNavigation() {
    this.container.addEventListener('keydown', (e) => {
      if (this.gameState?.phase !== 'playing' || this.gameState.currentPlayer !== 0 || this.isAnimating) return;

      const handEl = this.elements.players[0].hand;
      const selectableCards = handEl.querySelectorAll('.card.selectable:not(.placeholder)');
      const selectedCard = handEl.querySelector('.card.selected');

      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowRight':
          e.preventDefault();
          this._navigateCards(selectableCards, selectedCard, e.key === 'ArrowLeft' ? -1 : 1);
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (selectedCard) selectedCard.click();
          break;
        case 'Escape':
          if (selectedCard) {
            selectedCard.classList.remove('selected');
            soundManager.playClick();
          }
          break;
      }
    });
  }

  _navigateCards(cards, selected, direction) {
    if (cards.length === 0) return;
    const cardsArray = Array.from(cards);
    let index = selected ? cardsArray.indexOf(selected) : (direction > 0 ? -1 : cardsArray.length);
    index = (index + direction + cardsArray.length) % cardsArray.length;
    cardsArray.forEach(c => c.classList.remove('selected'));
    cardsArray[index].classList.add('selected');
    cardsArray[index].scrollIntoView({ behavior: 'smooth', inline: 'center' });
    soundManager.playClick();
  }

  _bindGameState() {
    if (!this.gameState) return;
    // Subscribe to game state events
    this.gameState.on('deal', (data) => this._onDeal(data));
    this.gameState.on('biddingStart', (data) => this._onBiddingStart(data));
    this.gameState.on('bidPlaced', (data) => this._onBidPlaced(data));
    this.gameState.on('playStart', (data) => this._onPlayStart(data));
    this.gameState.on('cardPlayed', (data) => this._onCardPlayed(data));
    this.gameState.on('trickComplete', (data) => this._onTrickComplete(data));
    this.gameState.on('turnChange', (data) => this._onTurnChange(data));
    this.gameState.on('roundEnd', (data) => this._onRoundEnd(data));
    this.gameState.on('gameOver', (data) => this._onGameOver(data));
    this.gameState.on('undo', (data) => this._onUndo(data));
    this.gameState.on('redo', (data) => this._onRedo(data));
  }

  setGameState(gameState) {
    // Remove old listeners if any
    if (this.gameState) {
      this.gameState.removeAllListeners();
    }
    this.gameState = gameState;
    this._bindGameState();
    this._updateActionBar();
    this._renderAllHands();
  }

  // ========== Event Handlers ==========

  _onDeal(data) {
    this._updatePlayerNames();
    this._clearAllHands();
    this.isAnimating = true;

    // Create card elements for animation
    const cardElements = [];
    const playerPositions = [];

    for (let p = 0; p < 4; p++) {
      data.hands[p].forEach(cardId => {
        const card = this._createCardElementForDeal(cardId, p, p === 0);
        cardElements.push(card);
        playerPositions.push(p);
      });
    }

    this.cardRenderer.animateDeal(cardElements, playerPositions, () => {
      this.isAnimating = false;
      this._renderAllHands();
    });
  }

  _onBiddingStart(data) {
    this._setPhase('Bidding');
    this._updateTurnIndicator(data.currentBidder);
    this._showActionBar(false);
    this._clearPlayHints();
  }

  _onBidPlaced(data) {
    this._updatePlayerBid(data.player, data.bid);
    soundManager.playBid();

    // Add bid pop animation
    const bidEl = this.elements.players[data.player].bid;
    bidEl.classList.add('bid-pop');
    setTimeout(() => bidEl.classList.remove('bid-pop'), 500);
  }

  _onPlayStart(data) {
    this._setPhase('Playing');
    this._updateTurnIndicator(data.leader);
    this._showActionBar(true);
    this._renderAllHands(); // Re-render to attach click handlers for human player
    this._showValidPlayHints();
  }

  _onCardPlayed(data) {
    this._removeCardFromHand(data.player, data.cardId);
    this._addCardToCenter(data.player, data.cardId);
    soundManager.playCardPlay();

    // Re-render human hand to update valid plays if it's human's turn
    if (this.gameState && this.gameState.currentPlayer === 0 && this.gameState.phase === 'playing') {
      this._renderHand(0);
    } else {
      // Just update hints
      this._showValidPlayHints();
    }
  }

  _onTrickComplete(data) {
    this.isAnimating = true;

    // Animate trick collection
    const centerCards = this.elements.centerTrick.querySelectorAll('.card');
    const cardArray = Array.from(centerCards);

    // Show winner flash
    this._flashWinner(data.winner);

    this.cardRenderer.animateTrickCollection(cardArray, data.winner, () => {
      this.elements.centerTrick.innerHTML = '';
      this._updateTricksWon(data.tricksWon);
      this.isAnimating = false;
    });
  }

  _flashWinner(winnerIndex) {
    const area = this.elements.players[winnerIndex].area;
    area.classList.add('trick-winner-flash');
    setTimeout(() => area.classList.remove('trick-winner-flash'), 1500);
  }

  _onTurnChange(data) {
    this._updateTurnIndicator(data.player);
    this._updateActionBar();
    // Re-render hand if it's human's turn to play
    if (this.gameState && this.gameState.currentPlayer === 0 && this.gameState.phase === 'playing') {
      this._renderHand(0);
    }
  }

  _onRoundEnd(data) {
    this._setPhase(`Round ${this.gameState.roundNumber} Complete`);
    this._showActionBar(false);
    this._updateScores(data.scores);

    // Add score pop animation
    this._animateScoreUpdate(data.scores);

    // Play win/lose sound for human player
    const humanTeam = 0; // Player 0 and 2
    const humanScore = data.scores.teamScores[0];
    if (humanScore > 0) soundManager.playRoundWin();
    else soundManager.playRoundLose();
  }

  _animateScoreUpdate(scores) {
    const team0Score = scores.teamScores?.[0] || 0;
    const team1Score = scores.teamScores?.[1] || 0;

    // Animate team 0 (players 0, 2)
    [0, 2].forEach(p => {
      const scoreEl = this.elements.players[p].score;
      const oldScore = parseInt(scoreEl.textContent) || 0;
      const newScore = scores.cumulativeScores?.[0] || oldScore;
      this._animateScoreChange(scoreEl, oldScore, newScore, team0Score > 0);
    });

    // Animate team 1 (players 1, 3)
    [1, 3].forEach(p => {
      const scoreEl = this.elements.players[p].score;
      const oldScore = parseInt(scoreEl.textContent) || 0;
      const newScore = scores.cumulativeScores?.[1] || oldScore;
      this._animateScoreChange(scoreEl, oldScore, newScore, team1Score > 0);
    });
  }

  _animateScoreChange(scoreEl, oldScore, newScore, isPositive) {
    if (oldScore === newScore) return;

    scoreEl.classList.add('score-pop');
    scoreEl.classList.toggle('score-positive', isPositive);
    scoreEl.classList.toggle('score-negative', !isPositive);
    scoreEl.textContent = newScore;

    setTimeout(() => {
      scoreEl.classList.remove('score-pop', 'score-positive', 'score-negative');
    }, 600);
  }

  _onGameOver(data) {
    this._setPhase('Game Over');
    this._showActionBar(false);
    const playerNames = this.gameState.players || ['You', 'East', 'Opponent (Top)', 'West'];
    const winnerName = playerNames[data.winner];
    this._showMessage(`${winnerName} wins!`);

    if (data.winner === 0) soundManager.playGameWin();
    else soundManager.playGameLose();
  }

  _onUndo(data) { this._renderAllHands(); this._updateActionBar(); }
  _onRedo(data) { this._renderAllHands(); this._updateActionBar(); }

  // ========== Rendering ==========

  _createCardElement(cardId, selectable = false, faceUp = true) {
    const card = Card.fromId(cardId);
    return this.cardRenderer.createCardElement(card, { faceUp, selectable, data: { player: 0 } });
  }

  _createCardElementForDeal(cardId, playerIndex, selectable = false) {
    const card = Card.fromId(cardId);
    const faceUp = playerIndex === 0;
    return this.cardRenderer.createCardElement(card, { faceUp, selectable, data: { player: playerIndex } });
  }

  _renderAllHands() {
    for (let p = 0; p < 4; p++) {
      this._renderHand(p);
    }
  }

  _renderHand(playerIndex) {
    const handEl = this.elements.players[playerIndex].hand;
    handEl.innerHTML = '';

    const hand = this.gameState.hands[playerIndex];
    const isHuman = playerIndex === 0 && this.gameState.isSinglePlayer;
    const isCurrentTurn = this.gameState.currentPlayer === playerIndex;
    const canPlay = isHuman && isCurrentTurn && this.gameState.phase === 'playing';
    const canBid = isHuman && isCurrentTurn && this.gameState.phase === 'bidding';

    // Get valid plays for hint highlighting
    const validPlays = canPlay ? this.gameState.getValidPlaysForCurrentPlayer() : [];

    hand.forEach((card, index) => {
      const cardEl = this.cardRenderer.createCardElement(card, {
        faceUp: playerIndex === 0,
        selectable: canPlay,
        data: { player: playerIndex, cardId: card.id, index }
      });

      // Ensure opponent cards always show face-down
      if (playerIndex !== 0) {
        cardEl.classList.remove('face-up');
        cardEl.classList.add('face-down');
        cardEl.innerHTML = '<div class="card-back-pattern"></div>';
      }

      // Highlight valid plays
      if (canPlay && validPlays.some(c => c.id === card.id)) {
        cardEl.classList.add('valid-play');
      }

      if (canPlay) {
        cardEl.addEventListener('click', () => this._onHumanCardClick(cardEl, card));
      }

      // Add entrance animation delay
      cardEl.style.animationDelay = `${index * 30}ms`;

      handEl.appendChild(cardEl);
    });

    // Add placeholder for empty slots (visual consistency) - only for human player
    const maxCards = 13;
    if (playerIndex === 0) {
      for (let i = hand.length; i < maxCards; i++) {
        handEl.appendChild(this.cardRenderer.createPlaceholder());
      }
    }
  }

  _onHumanCardClick(cardEl, card) {
    if (this.isAnimating) return;

    if (this.gameState.phase === 'playing') {
      // Check if valid play
      const validPlays = this.gameState.getValidPlaysForCurrentPlayer();
      const isValid = validPlays.some(c => c.id === card.id);

      if (!isValid) {
        soundManager.playError();
        cardEl.classList.add('shake');
        this._showToast('Must follow suit!', 'error');
        setTimeout(() => cardEl.classList.remove('shake'), 300);
        return;
      }

      // Play the card
      const result = this.gameState.playCard(card.id);
      if (result.success) {
        // Add play animation before removing
        cardEl.classList.add('card-played');
        soundManager.playCardPlay();
        setTimeout(() => {
          cardEl.remove();
          this._updateActionBar();
        }, 200);
      } else {
        soundManager.playError();
        cardEl.classList.add('shake');
        this._showToast(result.reason || 'Invalid play', 'error');
        setTimeout(() => cardEl.classList.remove('shake'), 300);
      }
    }
  }

  _showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    this.container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  _removeCardFromHand(playerIndex, cardId) {
    const handEl = this.elements.players[playerIndex].hand;
    const cardEl = handEl.querySelector(`[data-card-id="${cardId}"]`);
    if (cardEl) cardEl.remove();
  }

  _addCardToCenter(playerIndex, cardId) {
    const card = Card.fromId(cardId);
    const cardEl = this.cardRenderer.createCardElement(card, { faceUp: true });

    // Position based on player
    const positions = ['bottom', 'right', 'top', 'left'];
    cardEl.classList.add(`from-${positions[playerIndex]}`);

    this.elements.centerTrick.appendChild(cardEl);

    // Animate card play with flip and slide
    cardEl.style.opacity = '0';
    cardEl.style.transform = 'scale(0.8) rotate(-180deg)';
    cardEl.offsetHeight; // Force reflow

    requestAnimationFrame(() => {
      cardEl.style.transition = 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)';
      cardEl.style.opacity = '1';
      cardEl.style.transform = 'scale(1) rotate(0deg)';
    });
  }

  _clearAllHands() {
    for (let p = 0; p < 4; p++) {
      this.elements.players[p].hand.innerHTML = '';
      this.elements.players[p].trick.innerHTML = '';
      this.elements.players[p].bid.textContent = '';
    }
    this.elements.centerTrick.innerHTML = '';
  }

  _updatePlayerNames() {
    for (let p = 0; p < 4; p++) {
      this.elements.players[p].name.textContent = this.gameState.players[p] || PLAYER_NAMES[p];
    }
  }

  _updatePlayerBid(playerIndex, bid) {
    this.elements.players[playerIndex].bid.textContent = `Bid: ${bid}`;
  }

  _updateTricksWon(tricksWon) {
    for (let p = 0; p < 4; p++) {
      // Could show tricks won near player name
    }
  }

  _updateScores(data) {
    const scores = data.scores.cumulativeScores || data.scores.teamScores || [0, 0];
    // Team 0: players 0,2; Team 1: players 1,3
    this.elements.players[0].score.textContent = scores[0];
    this.elements.players[2].score.textContent = scores[0];
    this.elements.players[1].score.textContent = scores[1];
    this.elements.players[3].score.textContent = scores[1];
  }

  _updateTurnIndicator(playerIndex) {
    // Remove previous indicators
    document.querySelectorAll('.player-area.current-turn').forEach(el => el.classList.remove('current-turn'));
    document.querySelectorAll('.player-turn-ring.active').forEach(el => el.classList.remove('active'));

    if (playerIndex != null && this.elements.players[playerIndex]) {
      this.elements.players[playerIndex].area.classList.add('current-turn');
      this.elements.players[playerIndex].turnRing.classList.add('active');
    }

    // Update center indicator - use currentPlayer if not provided
    const idx = playerIndex !== undefined && this.elements.players[playerIndex] ? playerIndex : this.gameState?.currentPlayer;
    const names = this.gameState?.players || ['You', 'East', 'Opponent (Top)', 'West'];
    if (idx !== undefined && names[idx]) {
      this.elements.turnText.textContent = `${names[idx]}'s turn`;
    }

    // Add pulse animation only if we have a valid indicator
    const indicator = this.elements.turnIndicator;
    if (indicator) {
      indicator.classList.add('pulse');
      setTimeout(() => indicator.classList.remove('pulse'), 1000);
    }
  }

  _updateActionBar() {
    const canUndo = this.gameState.canUndo();
    const canRedo = this.gameState.canRedo();
    this.elements.btnUndo.disabled = !canUndo;
    this.elements.btnRedo.disabled = !canRedo;
    this.elements.btnUndo.style.display = this.gameState.isSinglePlayer ? 'inline-block' : 'none';
    this.elements.btnRedo.style.display = this.gameState.isSinglePlayer ? 'inline-block' : 'none';
  }

  _showActionBar(show) {
    this.elements.actionBar.style.display = show ? 'flex' : 'none';
  }

  _showValidPlayHints() {
    if (!this.gameState || this.gameState.currentPlayer !== 0 || this.gameState.phase !== 'playing') {
      this._clearPlayHints();
      return;
    }

    const validPlays = this.gameState.getValidPlaysForCurrentPlayer();
    const handEl = this.elements.players[0].hand;
    const cards = handEl.querySelectorAll('.card.selectable:not(.placeholder)');

    // Clear previous hints
    this._clearPlayHints();

    // Highlight valid plays
    cards.forEach(cardEl => {
      const cardId = cardEl.dataset.cardId;
      if (validPlays.some(c => c.id === cardId)) {
        cardEl.classList.add('valid-play');
      }
    });

    // Show hint text
    if (validPlays.length > 0) {
      const ledSuit = this.gameState.currentTrick.length > 0 ? this.gameState.currentTrick[0].suit : null;
      let hintText = '';
      if (ledSuit) {
        const suitNames = { S: 'Spades (♠)', H: 'Hearts (♥)', D: 'Diamonds (♦)', C: 'Clubs (♣)' };
        hintText = `Follow suit: ${suitNames[ledSuit]} (${validPlays.length} valid card${validPlays.length !== 1 ? 's' : ''})`;
      } else {
        hintText = `Lead any card (${validPlays.length} options)`;
      }
      this.elements.playHints.textContent = hintText;
      this.elements.playHints.classList.add('show');
    }
  }

  _clearPlayHints() {
    const handEl = this.elements.players[0].hand;
    const cards = handEl.querySelectorAll('.card.valid-play');
    cards.forEach(cardEl => cardEl.classList.remove('valid-play'));
    this.elements.playHints.classList.remove('show');
    this.elements.playHints.textContent = '';
  }

  _setPhase(phase) {
    this.elements.phaseIndicator.textContent = phase;
    this.elements.phaseIndicator.className = 'phase-indicator show';

    // Add specific phase class for styling
    const phaseLower = phase.toLowerCase();
    if (phaseLower.includes('bidding')) this.elements.phaseIndicator.classList.add('phase-bidding');
    else if (phaseLower.includes('playing')) this.elements.phaseIndicator.classList.add('phase-playing');
    else if (phaseLower.includes('deal')) this.elements.phaseIndicator.classList.add('phase-dealing');
    else if (phaseLower.includes('round')) this.elements.phaseIndicator.classList.add('phase-round-end');
    else if (phaseLower.includes('game over')) this.elements.phaseIndicator.classList.add('phase-game-over');

    setTimeout(() => {
      this.elements.phaseIndicator.classList.remove('show', 'phase-bidding', 'phase-playing', 'phase-dealing', 'phase-round-end', 'phase-game-over');
    }, 3000);
  }

  _showMessage(message) {
    // Create toast message
    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.textContent = message;
    this.container.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
  }

  // ========== Cleanup ==========

  destroy() {
    this.gameState.removeAllListeners();
    this.container.innerHTML = '';
  }
}

export default GameBoard;