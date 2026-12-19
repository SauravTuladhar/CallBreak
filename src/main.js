/**
 * Callbreak - Main Entry Point
 * Initializes game state, UI components, and event handlers
 */
import { GameState } from './core/GameState.js';
import { PHASES } from './core/Rules.js';
import { GameBoard } from './ui/GameBoard.js';
import { BiddingUI } from './ui/BiddingUI.js';
import { SettingsPanel } from './ui/SettingsPanel.js';
import { Scoreboard } from './ui/Scoreboard.js';
import { RulesModal } from './ui/RulesModal.js';
import { ChatUI } from './ui/ChatUI.js';
import { AIPlayer, createAI } from './core/AI.js';
import { Storage } from './utils/Storage.js';
import { soundManager } from './utils/SoundManager.js';
import { MultiplayerManager, LocalMultiplayerManager } from './core/Multiplayer.js';

// ========== Game Application Class ==========
class CallbreakApp {
  constructor() {
    this.gameState = null;
    this.gameBoard = null;
    this.biddingUI = null;
    this.settingsPanel = null;
    this.scoreboard = null;
    this.rulesModal = null;
    this.chatUI = null;
    this.aiPlayers = {};
    this.isOnlineGame = false;
    this.currentPage = 'main-menu';
    this.multiplayer = null;

    // Track event listeners and timeouts for cleanup
    this._eventListeners = new Map();
    this._timeouts = new Set();

    this._init();
  }

  _init() {
    console.log('CallbreakApp: _init() called');
    // Load settings
    const settings = Storage.getSettings();
    soundManager.setEnabled(settings.soundEnabled);
    soundManager.setVolume(settings.soundVolume);

    // Apply theme
    this._applyTheme(settings.theme);

    // Initialize multiplayer
    this.multiplayer = new MultiplayerManager();
    this._bindMultiplayerEvents();

    // Create UI components
    this._createUI();
    console.log('CallbreakApp: _createUI() done');

    // Bind global events
    this._bindGlobalEvents();
    console.log('CallbreakApp: _bindGlobalEvents() done');

    // Show main menu
    this._showPage('main-menu');
    console.log('CallbreakApp: _showPage(main-menu) done');

    // Check for saved game
    const savedState = Storage.loadGameState();
    if (savedState) {
      this._showResumePrompt(savedState);
    }
  }

  _createUI() {
    console.log('CallbreakApp: _createUI() called');
    // Game Board
    const gameBoardContainer = document.getElementById('game-board');
    console.log('gameBoardContainer:', gameBoardContainer);
    this.gameBoard = new GameBoard(gameBoardContainer, null); // Will set gameState later

    // Bidding UI
    const biddingContainer = document.getElementById('bidding-ui-container');
    console.log('biddingContainer:', biddingContainer);
    this.biddingUI = new BiddingUI(biddingContainer, null);

    // Settings Panel
    this.settingsPanel = new SettingsPanel(document.getElementById('modal-settings'));

    // Scoreboard
    this.scoreboard = new Scoreboard(document.getElementById('modal-scoreboard'), null);

    // Rules Modal
    this.rulesModal = new RulesModal(document.getElementById('modal-rules'));

    // Chat UI
    this.chatUI = new ChatUI(document.getElementById('modal-chat'), null);

    // Statistics Modal
    this._setupStatsModal();
    console.log('CallbreakApp: _createUI() done');
  }

  _bindMultiplayerEvents() {
    this.multiplayer.on('roomCreated', (data) => this._onRoomCreated(data));
    this.multiplayer.on('roomJoined', (data) => this._onRoomJoined(data));
    this.multiplayer.on('playerJoined', (data) => this._onPlayerJoined(data));
    this.multiplayer.on('playerLeft', (data) => this._onPlayerLeft(data));
    this.multiplayer.on('playerReady', (data) => this._onPlayerReady(data));
    this.multiplayer.on('playerNotReady', (data) => this._onPlayerNotReady(data));
    this.multiplayer.on('gameStarted', (data) => this._onOnlineGameStarted(data));
    this.multiplayer.on('gameStateUpdate', (data) => this._onOnlineGameStateUpdate(data));
    this.multiplayer.on('bidPlaced', (data) => this._onOnlineBidPlaced(data));
    this.multiplayer.on('cardPlayed', (data) => this._onOnlineCardPlayed(data));
    this.multiplayer.on('turnChange', (data) => this._onOnlineTurnChange(data));
    this.multiplayer.on('trickComplete', (data) => this._onOnlineTrickComplete(data));
    this.multiplayer.on('roundEnd', (data) => this._onOnlineRoundEnd(data));
    this.multiplayer.on('gameOver', (data) => this._onOnlineGameOver(data));
    this.multiplayer.on('chatMessage', (data) => this._onChatMessage(data));
    this.multiplayer.on('error', (data) => this._onMultiplayerError(data));
    this.multiplayer.on('roomList', (rooms) => this._onRoomList(rooms));
  }

  _bindGlobalEvents() {
    console.log('CallbreakApp: _bindGlobalEvents() called');

    // Main Menu Buttons
    const btnLocalGame = document.getElementById('btn-local-game');
    const btnOnlineGame = document.getElementById('btn-online-game');
    const btnSettings = document.getElementById('btn-settings');
    const btnRules = document.getElementById('btn-rules');
    const btnStats = document.getElementById('btn-stats');

    console.log('Main menu buttons:', { btnLocalGame, btnOnlineGame, btnSettings, btnRules, btnStats });

    btnLocalGame?.addEventListener('click', () => this.startLocalGame());
    btnOnlineGame?.addEventListener('click', () => this._showPage('online-lobby'));
    btnSettings?.addEventListener('click', () => this.settingsPanel.show());
    btnRules?.addEventListener('click', () => this.rulesModal.show());
    btnStats?.addEventListener('click', () => this._showStats());

    // Connect to multiplayer when entering lobby
    document.getElementById('online-lobby')?.addEventListener('transitionend', () => {
      if (this.currentPage === 'online-lobby' && this.multiplayer) {
        this.multiplayer.connect().catch(err => console.error('Multiplayer connect failed:', err));
      }
    });

    // Game Screen Controls
    document.getElementById('btn-menu')?.addEventListener('click', () => this._showPauseMenu());
    document.getElementById('btn-chat')?.addEventListener('click', () => this.chatUI.toggle());
    document.getElementById('btn-scoreboard')?.addEventListener('click', () => this.scoreboard.toggle());
    document.getElementById('btn-settings-game')?.addEventListener('click', () => this.settingsPanel.show());

    // Game Board Events
    this.gameBoard.on('undo', () => this._handleUndo());
    this.gameBoard.on('redo', () => this._handleRedo());

    // Settings Events
    this.settingsPanel.on('settingsChanged', (settings) => this._onSettingsChanged(settings));
    this.settingsPanel.on('cardBackChanged', (cardBack) => this._onCardBackChanged(cardBack));
    this.settingsPanel.on('statsReset', () => this._refreshStats());

    // Online Lobby (placeholder)
    document.getElementById('btn-back-lobby')?.addEventListener('click', () => this._showPage('main-menu'));
    document.getElementById('btn-create-room')?.addEventListener('click', () => this._createRoom());
    document.getElementById('btn-join-room')?.addEventListener('click', () => this._joinRoom());
    document.getElementById('btn-refresh-rooms')?.addEventListener('click', () => this._refreshRooms());

    // Room Screen
    document.getElementById('btn-leave-room')?.addEventListener('click', () => this._leaveRoom());
    document.getElementById('btn-start-game')?.addEventListener('click', () => this.multiplayer?.startGame());
    document.getElementById('btn-ready')?.addEventListener('click', () => this.multiplayer?.setReady(true));
    document.getElementById('btn-copy-code')?.addEventListener('click', () => this._copyRoomCode());

    // Online Lobby
    document.getElementById('btn-create-room')?.addEventListener('click', () => this._createRoom());
    document.getElementById('btn-join-room')?.addEventListener('click', () => this._joinRoom());
    document.getElementById('btn-refresh-rooms')?.addEventListener('click', () => this.multiplayer?.requestRoomList());

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => this._handleKeydown(e));

    // Handle visibility change (pause/resume audio)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        soundManager.setEnabled(false);
      } else if (this.settingsPanel.getSettings().soundEnabled) {
        soundManager.setEnabled(true);
      }
    });

    console.log('CallbreakApp: _bindGlobalEvents() done');
  }

  // ========== Game Initialization ==========

  startLocalGame(options = {}) {
    console.log('CallbreakApp: startLocalGame() called');
    const settings = Storage.getSettings();

    this.gameState = new GameState({
      targetScore: settings.targetScore,
      isSinglePlayer: true,
      aiDifficulties: options.aiDifficulties || {
        1: settings.aiDifficultyEast || 'medium',
        2: settings.aiDifficultyOpponent || 'medium',
        3: settings.aiDifficultyWest || 'medium'
      }
    });

    // Create AI players
    this.aiPlayers = {
      1: new AIPlayer(this.gameState.aiDifficulties[1]),
      2: new AIPlayer(this.gameState.aiDifficulties[2]),
      3: new AIPlayer(this.gameState.aiDifficulties[3])
    };

    // Rebind UI to new game state
    this._rebindGameState();

    // Start game
    this._showPage('game-screen');
    this.gameState.startNewGame();

    // Start AI turn handler
    this._startAITurnHandler();

    console.log('CallbreakApp: startLocalGame() done');
  }

  _rebindGameState() {
    // Update all UI components with new game state
    this.gameBoard.setGameState(this.gameState);
    this.biddingUI.setGameState(this.gameState);
    this.scoreboard.setGameState(this.gameState);
    this.chatUI.setGameState(this.gameState);
  }

  _startAITurnHandler() {
    const checkAITurn = () => {
      if (!this.gameState || this.gameState.isSinglePlayer === false) return;

      const currentPlayer = this.gameState.currentPlayer;
      if (currentPlayer !== 0 && this.aiPlayers[currentPlayer]) {
        // AI's turn
        this._makeAIMove(currentPlayer);
      }
    };

    // Check on turn changes - use once listeners to avoid duplicates
    this.gameState.once('turnChange', checkAITurn);
    this.gameState.once('biddingStart', checkAITurn);
    this.gameState.once('bidPlaced', checkAITurn);
    this.gameState.once('playStart', checkAITurn);
    this.gameState.once('trickComplete', checkAITurn);

    // Initial check
    checkAITurn();

    // Track listeners for cleanup
    this._eventListeners.set('ai-turn-check', () => {
      this.gameState.off('turnChange', checkAITurn);
      this.gameState.off('biddingStart', checkAITurn);
      this.gameState.off('bidPlaced', checkAITurn);
      this.gameState.off('playStart', checkAITurn);
      this.gameState.off('trickComplete', checkAITurn);
    });
  }

  async _makeAIMove(playerIndex) {
    if (!this.gameState || this.gameState.currentPlayer !== playerIndex) return;

    const ai = this.aiPlayers[playerIndex];
    if (!ai) return;

    try {
      if (this.gameState.phase === PHASES.BIDDING) {
        // AI Bidding
        const hand = this.gameState.getCurrentPlayerHand();
        const bid = ai.makeBid(hand, this.gameState.getGameStateForAI());
        const result = this.gameState.bid(bid);
        if (!result.success) {
          console.warn(`AI Player ${playerIndex} bid ${bid} rejected:`, result.reason);
          // Fallback: pick a valid bid
          const validBids = this.gameState.bidding.getValidBids();
          if (validBids.length > 0) {
            const fallbackBid = validBids[Math.floor(Math.random() * validBids.length)];
            console.log(`AI Player ${playerIndex} falling back to bid:`, fallbackBid);
            this.gameState.bid(fallbackBid);
          }
        }
      } else if (this.gameState.phase === PHASES.PLAYING) {
        // AI Card Play
        const hand = this.gameState.getCurrentPlayerHand();
        const validPlays = this.gameState.getValidPlaysForCurrentPlayer();
        if (validPlays.length === 0) {
          console.warn(`AI Player ${playerIndex} has no valid plays!`);
          return;
        }
        const card = ai.playCard(hand, validPlays, this.gameState.getGameStateForAI());
        if (card) {
          this.gameState.playCard(card.id);
        } else {
          console.warn(`AI Player ${playerIndex} returned no card, playing first valid`);
          this.gameState.playCard(validPlays[0].id);
        }
      }
    } catch (error) {
      console.error(`AI Player ${playerIndex} error:`, error);
      // Fallback to prevent game stall
      if (this.gameState.phase === PHASES.BIDDING) {
        const validBids = this.gameState.bidding.getValidBids();
        if (validBids.length > 0) {
          this.gameState.bid(validBids[0]);
        }
      } else if (this.gameState.phase === PHASES.PLAYING) {
        const validPlays = this.gameState.getValidPlaysForCurrentPlayer();
        if (validPlays.length > 0) {
          this.gameState.playCard(validPlays[0].id);
        }
      }
    }
  }

  // ========== UI Navigation ==========

  _showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
      page.classList.remove('active');
    });

    // Show target page
    const page = document.getElementById(pageId);
    if (page) {
      page.classList.add('active');
    }

    this.currentPage = pageId;

    // Update body class for CSS
    document.body.className = `page-${pageId}`;
  }

  _showPauseMenu() {
    // Could show a pause overlay
    if (confirm('Return to main menu? Current game will be saved.')) {
      this._saveAndExit();
    }
  }

  _saveAndExit() {
    if (this.gameState) {
      Storage.saveGameState(this.gameState.toJSON());
    }
    this._cleanupGame();
    this._showPage('main-menu');
  }

  _cleanupGame() {
    // Clean up all event listeners
    this._cleanupListeners();

    // Clear all timeouts
    this._cleanupTimeouts();

    this.aiPlayers = {};
    // Clean up UI component references
    this.gameBoard = null;
    this.biddingUI = null;
    this.scoreboard = null;
    this.settingsPanel = null;
  }

  _cleanupListeners() {
    this._eventListeners.forEach((handler, event) => {
      // Remove various event targets based on event name
      if (event.includes('ai-turn')) {
        if (this.gameState) {
          this.gameState.off('turnChange', handler);
          this.gameState.off('biddingStart', handler);
          this.gameState.off('bidPlaced', handler);
          this.gameState.off('playStart', handler);
          this.gameState.off('trickComplete', handler);
        }
      } else if (event.includes('settings')) {
        if (this.settingsPanel) {
          this.settingsPanel.container.removeEventListener(event, handler);
        }
      } else if (event.includes('gameboard')) {
        if (this.gameBoard && this.gameBoard.container) {
          this.gameBoard.container.removeEventListener(event, handler);
        }
      } else if (event.includes('biddingui')) {
        if (this.biddingUI && this.biddingUI.container) {
          this.biddingUI.container.removeEventListener(event, handler);
        }
      } else if (event.includes('scoreboard')) {
        if (this.scoreboard && this.scoreboard.container) {
          this.scoreboard.container.removeEventListener(event, handler);
        }
      } else if (event.includes('keydown')) {
        document.removeEventListener('keydown', handler);
      }
    });
    this._eventListeners.clear();
  }

  _cleanupTimeouts() {
    this._timeouts.forEach(timer => clearTimeout(timer));
    this._timeouts.clear();
  }

  _showTour() {
    const steps = [
      { title: 'Welcome to Callbreak!', message: 'Tap to start your first game.' },
      { title: 'Drag Cards', message: 'Drag cards to arrange your hand.' },
      { title: 'Set Target', message: 'Click the target area to set your goal.' },
      { title: 'Start Playing', message: 'Tap the start button to begin.' },
    ];
    let current = 0;
    const overlay = document.createElement('div');
    overlay.id = 'tour-overlay';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.backgroundColor = 'rgba(0,0,0,0.8)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = 9999;
    overlay.style.color = 'white';
    overlay.style.fontSize = '1.5rem';
    overlay.style.textAlign = 'center';
    document.body.appendChild(overlay);

    const content = document.createElement('div');
    content.style.backgroundColor = 'white';
    content.style.padding = '2rem';
    content.style.borderRadius = '8px';
    content.style.maxWidth = '400px';
    content.style.marginTop = '2rem';
    content.innerHTML = `<h3>${steps[current].title}</h3><p>${steps[current].message}</p>`;
    overlay.appendChild(content);

    const btnNext = document.createElement('button');
    btnNext.textContent = 'Next';
    btnNext.style.marginTop = '1rem';
    btnNext.style.padding = '0.5rem 1rem';
    btnNext.style.backgroundColor = '#007bff';
    btnNext.style.color = 'white';
    btnNext.style.border = 'none';
    btnNext.style.borderRadius = '4px';
    btnNext.onclick = () => {
      current++;
      if (current < steps.length) {
        content.innerHTML = `<h3>${steps[current].title}</h3><p>${steps[current].message}</p>`;
      } else {
        overlay.remove();
        localStorage.setItem('tourCompleted', 'true');
      }
    };
    overlay.appendChild(btnNext);
    document.body.appendChild(overlay);
  }

  _showResumePrompt(savedState) {
    const resume = confirm('Resumable game found. Continue?');
    if (resume) {
      this._resumeGame(savedState);
    } else {
      Storage.clearGameState();
    }
  }

  _resumeGame(savedState) {
    this.gameState = GameState.fromJSON(savedState);

    // Recreate AI players
    this.aiPlayers = {
      1: new AIPlayer(this.gameState.aiDifficulties[1]),
      2: new AIPlayer(this.gameState.aiDifficulties[2]),
      3: new AIPlayer(this.gameState.aiDifficulties[3])
    };

    this._rebindGameState();
    this._showPage('game-screen');
    this._startAITurnHandler();
  }

  // ========== Settings & Theme ==========

  _applyTheme(theme) {
    if (theme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else if (theme === 'high-contrast') {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
      document.documentElement.classList.remove('high-contrast');
    }
  }

  _onSettingsChanged(settings) {
    soundManager.setEnabled(settings.soundEnabled);
    soundManager.setVolume(settings.soundVolume);
    this._applyTheme(settings.theme);

    if (this.gameBoard) {
      this.gameBoard.cardRenderer.setAnimationSpeed(settings.animationSpeed);
      this.gameBoard.cardRenderer.cardBackClass = settings.cardBack;
      this.gameBoard._renderAllHands();
    }

    // Handle reduce motion
    if (settings.reduceMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }

    // Handle card size
    if (settings.cardSize) {
      document.documentElement.classList.remove('card-size-small', 'card-size-medium', 'card-size-large');
      document.documentElement.classList.add(`card-size-${settings.cardSize}`);
    }
  }

  _onCardBackChanged(cardBack) {
    if (this.gameBoard) {
      this.gameBoard.cardRenderer.cardBackClass = cardBack;
      this.gameBoard._renderAllHands();
    }
  }

  // ========== Undo/Redo ==========

  _handleUndo() {
    if (this.gameState && this.gameState.undo()) {
      this._startAITurnHandler(); // Re-check AI turns after undo
    }
  }

  _handleRedo() {
    if (this.gameState && this.gameState.redo()) {
      this._startAITurnHandler();
    }
  }

  // ========== Keyboard Shortcuts ==========

  _handleKeydown(e) {
    // Don't handle shortcuts when typing in inputs
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;

    switch (e.key) {
      case 'u':
      case 'U':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          this._handleUndo();
        }
        break;
      case 'r':
      case 'R':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          this._handleRedo();
        }
        break;
      case 'Escape':
        if (this.currentPage === 'game-screen') {
          this._showPauseMenu();
        } else if (this.currentPage === 'online-lobby' || this.currentPage === 'room-screen') {
          this._showPage('main-menu');
        }
        break;
      case ' ':
        // Space to play selected card (if human's turn)
        if (this.currentPage === 'game-screen' && this.gameState &&
            this.gameState.currentPlayer === 0 && this.gameState.phase === PHASES.PLAYING) {
          const selected = document.querySelector('.card.selected');
          if (selected) {
            selected.click();
          }
        }
        break;
    }
  }

  // ========== Statistics ==========

  _setupStatsModal() {
    const modal = document.getElementById('modal-stats');
    this.statsModal = modal;

    // Add click handler to existing close button
    const closeBtn = modal.querySelector('#btn-close-stats');
    if (closeBtn) {
      closeBtn.onclick = () => this._hideStats();
    }

    // Add refresh button
    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'btn btn-secondary btn-small';
    refreshBtn.textContent = 'Refresh';
    refreshBtn.onclick = () => this._refreshStats();
    modal.querySelector('.stats-header')?.appendChild(refreshBtn);
  }

  _showStats() {
    this._refreshStats();
    this.statsModal.style.display = 'block';
  }

  _hideStats() {
    this.statsModal.style.display = 'none';
  }

  _refreshStats() {
    const stats = Storage.getStatistics();
    const modal = this.statsModal;

    modal.querySelector('#stat-games-played').textContent = stats.gamesPlayed;
    modal.querySelector('#stat-games-won').textContent = stats.gamesWon;
    modal.querySelector('#stat-win-rate').textContent = stats.gamesPlayed > 0
      ? `${Math.round(stats.gamesWon / stats.gamesPlayed * 100)}%` : '0%';
    modal.querySelector('#stat-total-rounds').textContent = stats.totalRounds;
    modal.querySelector('#stat-total-tricks').textContent = stats.totalTricksWon;
    modal.querySelector('#stat-avg-tricks').textContent = stats.totalRounds > 0
      ? (stats.totalTricksWon / stats.totalRounds).toFixed(1) : '0';
    modal.querySelector('#stat-nil-attempts').textContent = stats.nilAttempts;
    modal.querySelector('#stat-nil-success').textContent = stats.nilAttempts > 0
      ? `${Math.round(stats.nilSuccesses / stats.nilAttempts * 100)}%` : '0%';
    modal.querySelector('#stat-best-score').textContent = stats.bestScore;
    modal.querySelector('#stat-win-streak').textContent = stats.winStreak;
  }

  // ========== Online Features ==========

  _createRoom() {
    const roomName = document.getElementById('room-name').value || 'My Game';
    const playerName = this.settingsPanel.getSettings().playerName || 'Player';
    this.multiplayer.createRoom(roomName, playerName);
  }

  _joinRoom() {
    const roomCode = document.getElementById('join-room-code').value.toUpperCase();
    if (roomCode.length === 6) {
      const playerName = this.settingsPanel.getSettings().playerName || 'Player';
      this.multiplayer.joinRoom(roomCode, playerName);
    } else {
      alert('Please enter a valid 6-character room code.');
    }
  }

  _onRoomList(rooms) {
    const roomList = document.getElementById('room-list');
    if (rooms.length === 0) {
      roomList.innerHTML = '<p class="text-muted">No rooms available</p>';
      return;
    }
    roomList.innerHTML = rooms.map(room => `
      <div class="room-item">
        <span>Room ${room.id}</span>
        <span>${room.playerCount}/${room.maxPlayers} players</span>
        <button class="btn btn-small" onclick="window.callbreakApp.multiplayer.joinRoom('${room.id}', '${this.settingsPanel.getSettings().playerName || 'Player'}')">Join</button>
      </div>
    `).join('');
  }

  _onRoomCreated(data) {
    this.isOnlineGame = true;
    this._showPage('room-screen');
    document.getElementById('room-title').textContent = 'Room';
    document.getElementById('room-code').textContent = data.roomId;
    this._updateRoomPlayers(data.players);
    document.getElementById('btn-start-game').style.display = 'inline-block';
  }

  _onRoomJoined(data) {
    this.isOnlineGame = true;
    this._showPage('room-screen');
    document.getElementById('room-title').textContent = 'Room';
    document.getElementById('room-code').textContent = data.roomId;
    this._updateRoomPlayers(data.players);
    document.getElementById('btn-start-game').style.display = data.isHost ? 'inline-block' : 'none';
  }

  _onPlayerJoined(data) {
    this._updateRoomPlayers(data.players);
  }

  _onPlayerLeft(data) {
    this._updateRoomPlayers(data.players);
  }

  _updateRoomPlayers(players) {
    const container = document.getElementById('room-players');
    if (!container) return;
    container.innerHTML = players.map(p => `
      <div class="room-player ${p.ready ? 'ready' : ''} ${p.isHost ? 'host' : ''}">
        <span class="player-name">${p.name} ${p.isHost ? '[CROWN]' : ''}</span>
        <span class="player-status">${p.ready ? '[CHECK] Ready' : 'Waiting...'}</span>
      </div>
    `).join('');
  }

  _onPlayerReady(data) {
    const container = document.getElementById('room-players');
    if (!container) return;
    const playerEl = container.querySelector(`.room-player[data-id="${data.playerId}"]`);
    if (playerEl) {
      playerEl.classList.add('ready');
      playerEl.querySelector('.player-status').textContent = '[CHECK] Ready';
    }
  }

  _onPlayerNotReady(data) {
    const container = document.getElementById('room-players');
    if (!container) return;
    const playerEl = container.querySelector(`.room-player[data-id="${data.playerId}"]`);
    if (playerEl) {
      playerEl.classList.remove('ready');
      playerEl.querySelector('.player-status').textContent = 'Waiting...';
    }
  }

  _leaveRoom() {
    this.multiplayer.leaveRoom();
    this.isOnlineGame = false;
    this._showPage('online-lobby');
  }

  _onOnlineGameStarted(data) {
    // Initialize game state from multiplayer
    this.gameState = new GameState({
      targetScore: 100,
      isSinglePlayer: false,
    });

    // Override with received game state
    Object.assign(this.gameState, data.gameState);

    // Rebind UI
    this._rebindGameState();

    // Show game screen
    this._showPage('game-screen');

    // Start the game
    this.gameState.emit('deal', { hands: data.gameState.hands.map(h => h.map(c => c.id)) });
  }

  _onOnlineGameStateUpdate(data) {
    if (!this.gameState) return;
    Object.assign(this.gameState, data.gameState);
    this._rebindGameState();
  }

  _onOnlineBidPlaced(data) {
    if (!this.gameState) return;
    this.gameState.bidding.bids = data.bids;
    this.gameState.bidding.currentBidderIndex = data.bids.findIndex(b => b === undefined);
    if (this.gameState.bidding.currentBidderIndex === -1) {
      this.gameState.bidding.currentBidderIndex = 0;
    }
    this.gameState.currentPlayer = this.gameState.bidding.currentBidderIndex;
    this.biddingUI._updateButtons();
    this.gameBoard._updateTurnIndicator(this.gameState.currentPlayer);
  }

  _onOnlineCardPlayed(data) {
    if (!this.gameState) return;
    // The game state will be updated via gameStateUpdate
    this.gameBoard._onCardPlayed(data);
  }

  _onOnlineTurnChange(data) {
    if (!this.gameState) return;
    this.gameState.currentPlayer = data.player;
    this.gameBoard._updateTurnIndicator(data.player);
    this.biddingUI._onTurnChange({ player: data.player });
  }

  _onOnlineTrickComplete(data) {
    if (!this.gameState) return;
    this.gameBoard._onTrickComplete(data);
  }

  _onOnlineRoundEnd(data) {
    if (!this.gameState) return;
    this.gameBoard._onRoundEnd({ scores: { teamScores: data.scores, cumulativeScores: data.scores } });
  }

  _onOnlineGameOver(data) {
    if (!this.gameState) return;
    this.gameBoard._onGameOver({ winner: data.winner });
  }

  _onChatMessage(data) {
    this.chatUI.addMessage(data.playerName, data.text, data.timestamp);
  }

  _onMultiplayerError(data) {
    alert(`Error: ${data.reason || data.type || 'Unknown error'}`);
  }

  _copyRoomCode() {
    const code = document.getElementById('room-code').textContent;
    navigator.clipboard.writeText(code).then(() => {
      this.gameBoard._showToast('Room code copied!', 'success');
    });
  }
}

// ========== Initialize App ==========

// Initialize the app - DOM is already ready since this module script is at bottom of body
// and ES modules are deferred
console.log('CallbreakApp: Initializing...');
window.callbreakApp = new CallbreakApp();
console.log('CallbreakApp: Initialized');

// Expose for debugging
window.CallbreakApp = CallbreakApp;

export default CallbreakApp;
