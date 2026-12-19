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

    // Track timeouts for cleanup
    this._timeouts = new Set();
    // Track event listeners for cleanup
    this._eventListeners = new Map();

    this._createBoard();
    this._bindGameState();
  }

  setGameState(gameState) {
    this.gameState = gameState;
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
          <div class="hand-area hand-left"></div>
          <div class="trick-area trick-left"></div>
        </div>

        <!-- Center Trick Display -->
        <div class="center-trick">
          <div class="trick-cards"></div>
        </div>

        <!-- Phase Indicator -->
        <div class="phase-indicator"></div>

        <!-- Action Bar -->
        <div class="action-bar" style="display: none;">
          <button class="btn btn-secondary btn-small" id="btn-undo" title="Undo (Ctrl+U)">
            <span>↶</span> Undo
          </button>
          <button class="btn btn-secondary btn-small" id="btn-redo" title="Redo (Ctrl+R)">
            <span>↷</span> Redo
          </button>
        </div>

        <!-- Play Hints -->
        <div class="play-hints" style="display: none;"></div>
      </div>
    `;

    this._cacheElements();
    this._bindUIEvents();
  }

  _cacheElements() {
    this.elements = {
      gameBoard: this.container.querySelector('.game-board'),
      playerAreas: {
        0: this.container.querySelector('.player-bottom'),
        1: this.container.querySelector('.player-right'),
        2: this.container.querySelector('.player-top'),
        3: this.container.querySelector('.player-left'),
      },
      handAreas: {
        0: this.container.querySelector('.hand-bottom'),
        1: this.container.querySelector('.hand-right'),
        2: this.container.querySelector('.hand-top'),
        3: this.container.querySelector('.hand-left'),
      },
      trickAreas: {
        0: this.container.querySelector('.trick-bottom'),
        1: this.container.querySelector('.trick-right'),
        2: this.container.querySelector('.trick-top'),
        3: this.container.querySelector('.trick-left'),
      },
      centerTrick: this.container.querySelector('.center-trick .trick-cards'),
      phaseIndicator: this.container.querySelector('.phase-indicator'),
      actionBar: this.container.querySelector('.action-bar'),
      playHints: this.container.querySelector('.play-hints'),
      undoBtn: this.container.querySelector('#btn-undo'),
      redoBtn: this.container.querySelector('#btn-redo'),
    };
  }

  _bindUIEvents() {
    // Undo/Redo buttons
    this.elements.undoBtn?.addEventListener('click', () => this.emit('undo'));
    this.elements.redoBtn?.addEventListener('click', () => this.emit('redo'));
  }

  _bindGameState() {
    if (!this.gameState) return;

    // Listen for game state changes
    this.gameState.on('deal', (data) => this._onDeal(data));
    this.gameState.on('biddingStart', (data) => this._onBiddingStart(data));
    this.gameState.on('bidPlaced', (data) => this._onBidPlaced(data));
    this.gameState.on('playStart', (data) => this._onPlayStart(data));
    this.gameState.on('turnChange', (data) => this._onTurnChange(data));
    this.gameState.on('cardPlayed', (data) => this._onCardPlayed(data));
    this.gameState.on('trickComplete', (data) => this._onTrickComplete(data));
    this.gameState.on('roundEnd', (data) => this._onRoundEnd(data));
    this.gameState.on('gameOver', (data) => this._onGameOver(data));
    this.gameState.on('undo', (data) => this._onUndo(data));
    this.gameState.on('redo', (data) => this._onRedo(data));
  }

  _onDeal(data) {
    this._updatePlayerNames();
    this._renderAllHands();
    this._updateActionBar();
    this._showPhaseIndicator('DEALING');
  }

  _onBiddingStart(data) {
    this._updatePlayerNames();
    this._showPhaseIndicator('BIDDING');
  }

  _onBidPlaced(data) {
    this._updatePlayerBid(data.player, data.bid);
    this._updateActionBar();
  }

  _onPlayStart(data) {
    this._showPhaseIndicator('PLAYING');
    this._updateActionBar();
  }

  _onTurnChange(data) {
    this._updateTurnIndicator(data.player);
    this._updateActionBar();
    this._updateValidPlayHints();
  }

  _onCardPlayed(data) {
    this._animateCardPlay(data.player, data.cardId);
    this._updateHandAfterPlay(data.player);
    this._updateCenterTrick();
    this._updateActionBar();
  }

  _onTrickComplete(data) {
    this._showTrickWinner(data.winner);
    this._updateTricksWon(data.tricksWon);
    this._updateCenterTrick();
    this._updateActionBar();
  }

  _onRoundEnd(data) {
    this._showRoundScores(data);
    this._updateActionBar();
  }

  _onGameOver(data) {
    this._showGameOver(data.winner);
    this._updateActionBar();
  }

  _onUndo(data) {
    this._renderAllHands();
    this._updateCenterTrick();
    this._updateActionBar();
    this._updateTurnIndicator(this.gameState.currentPlayer);
    this._updateValidPlayHints();
  }

  _onRedo(data) {
    this._renderAllHands();
    this._updateCenterTrick();
    this._updateActionBar();
    this._updateTurnIndicator(this.gameState.currentPlayer);
    this._updateValidPlayHints();
  }

  _updatePlayerNames() {
    if (!this.gameState) return;
    const players = this.gameState.players || PLAYER_NAMES;
    for (let i = 0; i < 4; i++) {
      const area = this.elements.playerAreas[i];
      if (area) {
        const nameEl = area.querySelector('.player-name');
        if (nameEl) nameEl.textContent = players[i];
      }
    }
  }

  _updatePlayerBid(playerIndex, bid) {
    const area = this.elements.playerAreas[playerIndex];
    if (!area) return;
    const bidEl = area.querySelector('.player-bid');
    if (bidEl) {
      bidEl.textContent = bid !== undefined ? `Bid: ${bid}` : '';
      bidEl.classList.add('bid-pop');
      setTimeout(() => bidEl.classList.remove('bid-pop'), 400);
    }
  }

  _updateTurnIndicator(playerIndex) {
    // Remove current-turn from all
    Object.values(this.elements.playerAreas).forEach(area => {
      area?.classList.remove('current-turn');
      const ring = area?.querySelector('.player-turn-ring');
      ring?.classList.remove('active');
    });

    // Add to current player
    const currentArea = this.elements.playerAreas[playerIndex];
    if (currentArea) {
      currentArea.classList.add('current-turn');
      const ring = currentArea.querySelector('.player-turn-ring');
      ring?.classList.add('active');
    }
  }

  _showPhaseIndicator(phase) {
    const indicator = this.elements.phaseIndicator;
    if (!indicator) return;

    indicator.className = `phase-indicator phase-${phase.toLowerCase()}`;
    indicator.textContent = phase;
    indicator.classList.add('show');

    // Hide after delay
    clearTimeout(this._phaseIndicatorTimeout);
    this._phaseIndicatorTimeout = setTimeout(() => {
      indicator.classList.remove('show');
    }, 3000);
  }

  _renderAllHands() {
    if (!this.gameState) return;
    for (let i = 0; i < 4; i++) {
      this._renderHand(i);
    }
  }

  _renderHand(playerIndex) {
    const handArea = this.elements.handAreas[playerIndex];
    if (!handArea) return;

    const hand = this.gameState.hands[playerIndex] || [];
    const isHuman = playerIndex === 0 && this.gameState.isSinglePlayer;
    const isCurrentTurn = this.gameState.currentPlayer === playerIndex && this.gameState.phase === 'playing';
    const validPlays = isCurrentTurn ? this.gameState.getValidPlaysForCurrentPlayer() : [];

    handArea.innerHTML = '';

    hand.forEach((card, index) => {
      const cardEl = this.cardRenderer.createCardElement(card, {
        faceDown: !isHuman,
        selectable: isHuman && isCurrentTurn && validPlays.some(c => c.id === card.id),
        draggable: isHuman && isCurrentTurn,
        onClick: (el, c) => this._onHumanCardClick(el, c),
        onDragStart: (e, el, c) => this._addDragEvents(e, el, playerIndex, c.id),
      });
      handArea.appendChild(cardEl);
    });
  }

  _updateHandAfterPlay(playerIndex) {
    this._renderHand(playerIndex);
  }

  _animateCardPlay(playerIndex, cardId) {
    const card = Card.fromId(cardId);
    if (!card) return;

    // Get player area position
    const area = this.elements.playerAreas[playerIndex];
    if (!area) return;

    const handArea = this.elements.handAreas[playerIndex];
    const trickArea = this.elements.trickAreas[playerIndex];

    // Create temporary card element for animation
    const cardEl = this.cardRenderer.createCardElement(card, { faceDown: false });
    cardEl.style.position = 'absolute';
    cardEl.style.zIndex = '1000';
    cardEl.style.pointerEvents = 'none';

    // Position at hand area
    const handRect = handArea.getBoundingClientRect();
    const boardRect = this.elements.gameBoard.getBoundingClientRect();
    cardEl.style.left = `${handRect.left - boardRect.left + handRect.width / 2 - 36}px`;
    cardEl.style.top = `${handRect.top - boardRect.top + handRect.height / 2 - 50}px`;

    this.elements.gameBoard.appendChild(cardEl);

    // Animate to center trick
    const centerRect = this.elements.centerTrick.getBoundingClientRect();
    const targetX = centerRect.left - boardRect.left + centerRect.width / 2 - 36;
    const targetY = centerRect.top - boardRect.top + centerRect.height / 2 - 50;

    requestAnimationFrame(() => {
      cardEl.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
      cardEl.style.left = `${targetX}px`;
      cardEl.style.top = `${targetY}px`;
      cardEl.style.transform = 'scale(1)';

      setTimeout(() => {
        cardEl.remove();
        this._updateCenterTrick();
      }, 400);
    });
  }

  _updateCenterTrick() {
    if (!this.gameState) return;
    const centerTrick = this.elements.centerTrick;
    if (!centerTrick) return;

    centerTrick.innerHTML = '';

    this.gameState.currentTrick.forEach((card, i) => {
      const cardEl = this.cardRenderer.createCardElement(card, { faceDown: false });
      cardEl.style.width = '72px';
      cardEl.style.height = '100px';
      cardEl.style.opacity = '0';
      cardEl.style.transform = 'scale(0.8)';
      cardEl.style.setProperty('--rotation', `${(i - 1.5) * 15}deg`);
      centerTrick.appendChild(cardEl);

      requestAnimationFrame(() => {
        cardEl.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
        cardEl.style.opacity = '1';
        cardEl.style.transform = 'scale(1)';
      });
    });
  }

  _showTrickWinner(winner) {
    const area = this.elements.playerAreas[winner];
    if (!area) return;
    area.classList.add('trick-winner-flash');
    setTimeout(() => area.classList.remove('trick-winner-flash'), 1500);
  }

  _updateTricksWon(tricksWon) {
    if (!this.gameState) return;
    // Could display trick counts
  }

  _showRoundScores(data) {
    // Toast with round scores
    const scores = data.scores?.teamScores || [0, 0];
    this._showToast(`Round complete: Team 0: ${scores[0]} | Team 1: ${scores[1]}`, 'info');
  }

  _showGameOver(winner) {
    const teamNames = ['Team 0 (You & Opp)', 'Team 1 (East & West)'];
    this._showToast(`Game Over! ${teamNames[winner]} wins!`, 'success');
  }

  _updateActionBar() {
    if (!this.gameState) return;

    const canUndo = this.gameState.canUndo();
    const canRedo = this.gameState.canRedo();

    this.elements.undoBtn.disabled = !canUndo;
    this.elements.redoBtn.disabled = !canRedo;

    // Show action bar during play phase
    if (this.gameState.phase === 'playing' || this.gameState.phase === 'bidding') {
      this.elements.actionBar.style.display = 'flex';
    } else {
      this.elements.actionBar.style.display = 'none';
    }
  }

  _updateValidPlayHints() {
    if (!this.gameState || this.gameState.phase !== 'playing') {
      this.elements.playHints.style.display = 'none';
      return;
    }

    const validPlays = this.gameState.getValidPlaysForCurrentPlayer();
    if (validPlays.length === 0) {
      this.elements.playHints.style.display = 'none';
      return;
    }

    // Show hints for human player
    if (this.gameState.currentPlayer === 0 && this.gameState.isSinglePlayer) {
      const suitCounts = {};
      validPlays.forEach(c => {
        suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1;
      });

      const hints = Object.entries(suitCounts).map(([suit, count]) => {
        const symbol = { S: '♠', H: '♥', D: '♦', C: '♣' }[suit];
        return `${symbol} ${count}`;
      }).join(' • ');

      this.elements.playHints.textContent = `Playable: ${hints}`;
      this.elements.playHints.style.display = 'block';
    } else {
      this.elements.playHints.style.display = 'none';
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

  _addDragEvents(e, cardEl, playerIndex, cardId) {
    // This is called as the dragstart handler, so we handle the dragstart here
    e.dataTransfer.setData('text/plain', cardId);
    e.dataTransfer.effectAllowed = 'move';
    cardEl.classList.add('dragging');
    soundManager.playDragStart();

    // Also add the other drag events to the card element
    cardEl.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      cardEl.classList.add('drop-target');
    }, { once: false });

    cardEl.addEventListener('dragleave', () => {
      cardEl.classList.remove('drop-target');
    }, { once: false });

    cardEl.addEventListener('drop', (ev) => {
      ev.preventDefault();
      cardEl.classList.remove('dragging', 'drop-target');

      const draggedCardId = ev.dataTransfer.getData('text/plain');
      const targetHandEl = cardEl.parentElement; // The hand area
      const cardsEl = targetHandEl.querySelectorAll('.card.selectable:not(.placeholder)');
      const cardsArray = Array.from(cardsEl);

      // Find the index where the drop occurred
      let dropIndex = -1;
      const rect = cardEl.getBoundingClientRect();
      const handRect = targetHandEl.getBoundingClientRect();

      // Calculate the position relative to the hand
      const x = rect.left - handRect.left;
      const y = rect.top - handRect.top;

      // Determine which card the drop is over
      for (let i = 0; i < cardsArray.length; i++) {
        const cardRect = cardsArray[i].getBoundingClientRect();
        if (x >= cardRect.left && x <= cardRect.right && y >= cardRect.top && y <= cardRect.bottom) {
          dropIndex = i;
          break;
        }
      }

      if (dropIndex === -1) {
        // Drop outside any card, maybe at the end
        dropIndex = cardsArray.length;
      }

      // Only allow reordering if it's the human player's turn and the card is playable
      if (this.gameState?.phase === 'playing' && this.gameState.currentPlayer === 0 && this.gameState.getValidPlaysForCurrentPlayer().some(c => c.id === draggedCardId)) {
        // Check if the move is valid (same suit or any card if leading)
        const currentTrick = this.gameState.currentTrick;
        const ledSuit = currentTrick.length > 0 ? currentTrick[0].suit : null;
        const card = this.gameState.getCardById(draggedCardId);

        let isValidMove = true;
        if (ledSuit && card.suit !== ledSuit) {
          isValidMove = false;
        }

        if (isValidMove) {
          // Update the game state: move the card to the new position
          const hand = this.gameState.hands[playerIndex];
          const cardIndex = hand.findIndex(c => c.id === draggedCardId);
          if (cardIndex === -1) return; // Card not found

          // Remove the card from its current position and insert at dropIndex
          const cardObject = hand[cardIndex];
          hand.splice(cardIndex, 1);
          hand.splice(dropIndex, 0, cardObject);

          // Update the UI
          this._renderHand(playerIndex); // Re-render the hand to reflect the new order
          soundManager.playDragDrop();
        } else {
          this._showToast('Must follow suit!', 'error');
        }
      } else {
        this._showToast('Cannot play this card here', 'error');
      }
    });
  }

  _showToast(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 200px;
      left: 50%;
      transform: translateX(-50%) translateY(100px);
      padding: 12px 24px;
      border-radius: 12px;
      font-weight: 600;
      font-size: 14px;
      box-shadow: 0 8px 32px var(--shadow-strong);
      opacity: 0;
      z-index: 200;
      transition: all var(--transition-normal);
      pointer-events: none;
    `;

    const colors = {
      error: { bg: 'var(--error-color)', color: 'white' },
      success: { bg: 'var(--success-color)', color: 'white' },
      info: { bg: 'var(--accent-cyan)', color: 'var(--bg-primary)' },
    };

    const color = colors[type] || colors.info;
    toast.style.background = color.bg;
    toast.style.color = color.color;

    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(-50%) translateY(0)';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(-50%) translateY(100px)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  getCardById(cardId) {
    if (!this.gameState) return null;
    for (const hand of this.gameState.hands) {
      const card = hand.find(c => c.id === cardId);
      if (card) return card;
    }
    return null;
  }

  destroy() {
    // Clear all timeouts
    this._timeouts.forEach(timer => clearTimeout(timer));
    this._timeouts.clear();

    // Clear phase indicator timeout
    clearTimeout(this._phaseIndicatorTimeout);

    // Remove event listeners from gameState
    if (this.gameState) {
      this.gameState.off('deal', this._onDeal);
      this.gameState.off('biddingStart', this._onBiddingStart);
      this.gameState.off('bidPlaced', this._onBidPlaced);
      this.gameState.off('playStart', this._onPlayStart);
      this.gameState.off('turnChange', this._onTurnChange);
      this.gameState.off('cardPlayed', this._onCardPlayed);
      this.gameState.off('trickComplete', this._onTrickComplete);
      this.gameState.off('roundEnd', this._onRoundEnd);
      this.gameState.off('gameOver', this._onGameOver);
      this.gameState.off('undo', this._onUndo);
      this.gameState.off('redo', this._onRedo);
    }

    // Clean up container
    this.container.innerHTML = '';
  }
}

export default GameBoard;