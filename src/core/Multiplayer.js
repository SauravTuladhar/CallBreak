/**
 * Multiplayer Network Manager for Callbreak
 * Handles WebSocket connections, room management, and game state synchronization
 */
import { EventEmitter } from '../utils/EventEmitter.js';
import { GameState } from './GameState.js';

const MESSAGE_TYPES = {
  // Room management
  CREATE_ROOM: 'create_room',
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  ROOM_LIST: 'room_list',
  ROOM_CREATED: 'room_created',
  ROOM_JOINED: 'room_joined',
  ROOM_LEFT: 'room_left',
  PLAYER_JOINED: 'player_joined',
  PLAYER_LEFT: 'player_left',
  PLAYER_READY: 'player_ready',
  PLAYER_NOT_READY: 'player_not_ready',
  START_GAME: 'start_game',
  GAME_STARTED: 'game_started',
  GAME_STATE: 'game_state',
  BID: 'bid',
  PLAY_CARD: 'play_card',
  TURN_CHANGE: 'turn_change',
  TRICK_COMPLETE: 'trick_complete',
  ROUND_END: 'round_end',
  GAME_OVER: 'game_over',
  CHAT_MESSAGE: 'chat_message',
  ERROR: 'error',
  ROOM_FULL: 'room_full',
  ROOM_NOT_FOUND: 'room_not_found',
  GAME_IN_PROGRESS: 'game_in_progress',
  INVALID_ACTION: 'invalid_action',
};

const DEFAULT_SIGNALING_SERVER = 'wss://callbreak-signaling.example.com'; // Replace with actual server

export class MultiplayerManager extends EventEmitter {
  constructor(options = {}) {
    super();
    this.signalingUrl = options.signalingUrl || DEFAULT_SIGNALING_SERVER;
    this.ws = null;
    this.roomId = null;
    this.playerId = null;
    this.playerName = null;
    this.isHost = false;
    this.players = [];
    this.gameState = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.messageQueue = [];
    this.isConnected = false;
    this._heartbeatInterval = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      console.log('[Multiplayer] Attempting to connect to', this.signalingUrl);
      try {
        this.ws = new WebSocket(this.signalingUrl);

        this.ws.onopen = () => {
          console.log('[Multiplayer] Connected to signaling server');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this._startHeartbeat();
            this._flushMessageQueue();
          resolve();
        };

        this.ws.onmessage = (event) => {
          console.log('[Multiplayer] Received message:', event.data);
          this._handleMessage(JSON.parse(event.data));
        };

        this.ws.onclose = () => {
          console.log('[Multiplayer] Disconnected from signaling server');
          this.isConnected = false;
          this._stopHeartbeat();
          this._attemptReconnect();
        };

        this.ws.onerror = (error) => {
          console.error('[Multiplayer] WebSocket error:', error);
          if (!this.isConnected) {
            reject(error);
          }
        };
      } catch (error) {
        console.error('[Multiplayer] Connection error:', error);
        reject(error);
      }
    });
  }

  _startHeartbeat() {
    this._heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000);
  }

  _stopHeartbeat() {
    if (this._heartbeatInterval) {
      clearInterval(this._heartbeatInterval);
      this._heartbeatInterval = null;
    }
  }

  _attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      console.log(`[Multiplayer] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
      setTimeout(() => this.connect(), delay);
    } else {
      this.emit('connectionFailed', { reason: 'Max reconnect attempts reached' });
    }
  }

  _send(message) {
    const data = JSON.stringify(message);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(data);
    } else {
      this.messageQueue.push(data);
    }
  }

  _flushMessageQueue() {
    while (this.messageQueue.length > 0 && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(this.messageQueue.shift());
    }
  }

  _handleMessage(message) {
    switch (message.type) {
      case 'pong':
        break;
      case MESSAGE_TYPES.ROOM_CREATED:
        this.roomId = message.roomId;
        this.playerId = message.playerId;
        this.isHost = true;
        this.players = message.players;
        // Initialize game state for multiplayer
        this.gameState = new GameState({
          players: this.players,
          isSinglePlayer: false,
          targetScore: 51,
          aiDifficulties: { 1: 'medium', 2: 'medium', 3: 'medium' }
        });
        this.emit('roomCreated', message);
        break;
      case MESSAGE_TYPES.ROOM_JOINED:
        this.roomId = message.roomId;
        this.playerId = message.playerId;
        this.isHost = message.isHost || false;
        this.players = message.players;
        // Initialize or update game state for joined players
        if (!this.gameState) {
          this.gameState = new GameState({
            players: this.players,
            isSinglePlayer: false,
            targetScore: 51,
            aiDifficulties: { 1: 'medium', 2: 'medium', 3: 'medium' }
          });
        } else {
          this.gameState.players = this.players;
        }
        this.emit('roomJoined', message);
        break;
      case MESSAGE_TYPES.PLAYER_JOINED:
        this.players = message.players;
        if (this.gameState) {
          this.gameState.players = this.players;
        }
        this.emit('playerJoined', message);
        break;
      case MESSAGE_TYPES.PLAYER_LEFT:
        this.players = message.players;
        if (this.gameState) {
          this.gameState.players = this.players;
        }
        this.emit('playerLeft', message);
        break;
      case MESSAGE_TYPES.PLAYER_READY:
        this._updatePlayerReady(message.playerId, true);
        this.emit('playerReady', message);
        break;
      case MESSAGE_TYPES.PLAYER_NOT_READY:
        this._updatePlayerReady(message.playerId, false);
        this.emit('playerNotReady', message);
        break;
      case MESSAGE_TYPES.GAME_STARTED:
        this.gameState = message.gameState;
        this.emit('gameStarted', message);
        break;
      case MESSAGE_TYPES.GAME_STATE:
        this.gameState = message.gameState;
        this.emit('gameStateUpdate', message);
        break;
      case MESSAGE_TYPES.BID:
        this.emit('bidPlaced', message);
        break;
      case MESSAGE_TYPES.PLAY_CARD:
        this.emit('cardPlayed', message);
        break;
      case MESSAGE_TYPES.TURN_CHANGE:
        this.emit('turnChange', message);
        break;
      case MESSAGE_TYPES.TRICK_COMPLETE:
        this.emit('trickComplete', message);
        break;
      case MESSAGE_TYPES.ROUND_END:
        this.emit('roundEnd', message);
        break;
      case MESSAGE_TYPES.GAME_OVER:
        this.emit('gameOver', message);
        break;
      case MESSAGE_TYPES.CHAT_MESSAGE:
        this.emit('chatMessage', message);
        break;
      case MESSAGE_TYPES.ERROR:
      case MESSAGE_TYPES.ROOM_FULL:
      case MESSAGE_TYPES.ROOM_NOT_FOUND:
      case MESSAGE_TYPES.GAME_IN_PROGRESS:
      case MESSAGE_TYPES.INVALID_ACTION:
        this.emit('error', message);
        break;
      case MESSAGE_TYPES.ROOM_LIST:
        this.emit('roomList', message.rooms);
        break;
      default:
        console.warn('[Multiplayer] Unknown message type:', message.type);
    }
  }

  _updatePlayerReady(playerId, ready) {
    const player = this.players.find(p => p.id === playerId);
    if (player) {
      player.ready = ready;
    }
  }

  createRoom(roomName, playerName, maxPlayers = 4) {
    this.playerName = playerName;
    this._send({
      type: MESSAGE_TYPES.CREATE_ROOM,
      roomName,
      playerName,
      maxPlayers,
    });
  }

  joinRoom(roomId, playerName) {
    this.roomId = roomId;
    this.playerName = playerName;
    this._send({
      type: MESSAGE_TYPES.JOIN_ROOM,
      roomId,
      playerName,
    });
  }

  leaveRoom() {
    if (this.roomId) {
      this._send({
        type: MESSAGE_TYPES.LEAVE_ROOM,
        roomId: this.roomId,
        playerId: this.playerId,
      });
      this.roomId = null;
      this.isHost = false;
      this.players = [];
      this.gameState = null;
    }
  }

  requestRoomList() {
    this._send({ type: MESSAGE_TYPES.ROOM_LIST });
  }

  setReady(ready) {
    this._send({
      type: ready ? MESSAGE_TYPES.PLAYER_READY : MESSAGE_TYPES.PLAYER_NOT_READY,
      roomId: this.roomId,
      playerId: this.playerId,
    });
  }

  startGame() {
    if (!this.isHost) {
      this.emit('error', { reason: 'Only host can start game' });
      return;
    }
    this._send({
      type: MESSAGE_TYPES.START_GAME,
      roomId: this.roomId,
    });
  }

  sendBid(bid) {
    this._send({
      type: MESSAGE_TYPES.BID,
      roomId: this.roomId,
      playerId: this.playerId,
      bid,
    });
  }

  sendPlayCard(cardId) {
    this._send({
      type: MESSAGE_TYPES.PLAY_CARD,
      roomId: this.roomId,
      playerId: this.playerId,
      cardId,
    });
  }

  sendChatMessage(text) {
    this._send({
      type: MESSAGE_TYPES.CHAT_MESSAGE,
      roomId: this.roomId,
      playerId: this.playerId,
      playerName: this.playerName,
      text,
      timestamp: Date.now(),
    });
  }

  disconnect() {
    this.leaveRoom();
    this._stopHeartbeat();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }

  getPlayers() {
    return this.players;
  }

  getRoomId() {
    return this.roomId;
  }

  getPlayerId() {
    return this.playerId;
  }

  isPlayerHost() {
    return this.isHost;
  }
}

// Fallback: Local multiplayer simulation for testing without server
export class LocalMultiplayerManager extends EventEmitter {
  constructor() {
    super();
    this.roomId = null;
    this.playerId = 'local-' + Math.random().toString(36).substr(2, 9);
    this.playerName = null;
    this.isHost = false;
    this.players = [];
    this.gameState = null;
    this._localRooms = new Map(); // roomId -> { players, gameState, hostId }
  }

  async connect() {
    // Simulate connection
    this.isConnected = true;
    return Promise.resolve();
  }

  createRoom(roomName, playerName, maxPlayers = 4) {
    this.playerName = playerName;
    this.roomId = 'room-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    this.isHost = true;
    this.players = [{
      id: this.playerId,
      name: playerName,
      ready: false,
      isHost: true,
    }];

    this._localRooms.set(this.roomId, {
      hostId: this.playerId,
      players: [...this.players],
      gameState: null,
      maxPlayers,
    });

    // Emit roomCreated event for consistency with server
    setTimeout(() => {
      this.emit('roomCreated', {
        roomId: this.roomId,
        playerId: this.playerId,
        players: this.players,
      });
    }, 100);

    // Initialize game state with player objects (consistent with server)
    this.gameState = new GameState({
      players: this.players,
      isSinglePlayer: true,
      targetScore: 51,
      aiDifficulties: { 1: 'medium', 2: 'medium', 3: 'medium' }
    });
  }

  joinRoom(roomId, playerName) {
    const room = this._localRooms.get(roomId);
    if (!room) {
      setTimeout(() => {
        this.emit('error', { type: 'ROOM_NOT_FOUND', reason: 'Room not found' });
      }, 100);
      return;
    }
    if (room.players.length >= room.maxPlayers) {
      setTimeout(() => {
        this.emit('error', { type: 'ROOM_FULL', reason: 'Room is full' });
      }, 100);
      return;
    }

    this.playerName = playerName;
    this.roomId = roomId;
    this.isHost = false;

    const newPlayer = {
      id: this.playerId,
      name: playerName,
      ready: false,
      isHost: false,
    };

    room.players.push(newPlayer);
    this.players = [...room.players];

    // Update game state players with objects (consistent with server)
    if (this.gameState) {
      this.gameState.players = room.players;
    }

    setTimeout(() => {
      this.emit('roomJoined', {
        roomId: this.roomId,
        playerId: this.playerId,
        isHost: false,
        players: this.players,
      });

      // Notify other players
      room.players.forEach(p => {
        if (p.id !== this.playerId) {
          this.emit('playerJoined', { players: this.players });
        }
      });
    }, 100);
  }

  leaveRoom() {
    if (this.roomId) {
      const room = this._localRooms.get(this.roomId);
      if (room) {
        room.players = room.players.filter(p => p.id !== this.playerId);
        this.players = [...room.players];

        // Update game state players
        if (this.gameState) {
          this.gameState.players = room.players;
        }

        if (room.players.length === 0) {
          this._localRooms.delete(this.roomId);
        } else if (room.hostId === this.playerId) {
          // Transfer host to next player
          room.hostId = room.players[0].id;
          room.players[0].isHost = true;
          this.emit('playerLeft', { players: this.players });
        }
      }

      this.roomId = null;
      this.isHost = false;
      this.players = [];
      this.gameState = null;
    }
  }

  requestRoomList() {
    const rooms = [];
    this._localRooms.forEach((room, roomId) => {
      rooms.push({
        id: roomId,
        playerCount: room.players.length,
        maxPlayers: room.maxPlayers,
        inGame: !!room.gameState,
      });
    });
    setTimeout(() => this.emit('roomList', rooms), 100);
  }

  setReady(ready) {
    const room = this._localRooms.get(this.roomId);
    if (room) {
      const player = room.players.find(p => p.id === this.playerId);
      if (player) {
        player.ready = ready;
        this.players = [...room.players];
        setTimeout(() => {
          this.emit(ready ? 'playerReady' : 'playerNotReady', { playerId: this.playerId });
        }, 50);
      }
    }
  }

  startGame() {
    if (!this.isHost) {
      this.emit('error', { reason: 'Only host can start game' });
      return;
    }

    const room = this._localRooms.get(this.roomId);
    if (!room) return;

    const allReady = room.players.every(p => p.ready);
    if (!allReady && room.players.length > 1) {
      this.emit('error', { reason: 'Not all players are ready' });
      return;
    }

    // Create game state if not already created
    if (!this.gameState) {
      this.gameState = new GameState({
        players: room.players,  // FIXED: Use player objects instead of names
        isSinglePlayer: true,
        targetScore: 51,
        aiDifficulties: { 1: 'medium', 2: 'medium', 3: 'medium' }
      });
    }

    // Start the game
    this.gameState.startNewGame();

    // Emit gameStarted event after dealing
    setTimeout(() => {
      this.emit('gameStarted', { gameState: this.gameState.toJSON() });
    }, 100);
  }

  sendBid(bid) {
    const room = this._localRooms.get(this.roomId);
    if (!room || !room.gameState) return;

    const playerIndex = room.players.findIndex(p => p.id === this.playerId);
    if (playerIndex === -1) return;

    // Use GameState's bid method
    const result = this.gameState.bid(bid);
    if (result.success) {
      this.emit('bidPlaced', { player: playerIndex, bid, bids: this.gameState.bidding.getBids() });
      if (this.gameState.bidding.isComplete()) {
        // Start play phase
        this._safeSetTimeout(() => this.gameState._startPlay(), 500);
      } else {
        this.currentPlayer = result.nextBidder;
        this.emit('turnChange', { player: this.currentPlayer, phase: this.gameState.phase });
      }
    }
    return result;
  }

  sendPlayCard(cardId) {
    const room = this._localRooms.get(this.roomId);
    if (!room || !room.gameState || room.gameState.phase !== 'playing') return;

    const playerIndex = room.players.findIndex(p => p.id === this.playerId);
    if (playerIndex === -1) return;

    // Use GameState's playCard method
    const result = this.gameState.playCard(cardId);
    if (result.success) {
      this.emit('cardPlayed', { player: playerIndex, cardId, card: this.gameState.currentTrick.map(c => c.toShortString()) });
    }
    return result;
  }

  _safeSetTimeout(callback, delay) {
    const id = setTimeout(() => {
      this._pendingTimeouts = this._pendingTimeouts.filter(t => t !== id);
      callback();
    }, delay);
    this._pendingTimeouts.push(id);
    return id;
  }

  _evaluateTrick(trick, leader) {
    if (trick.length === 0) return leader;
    const ledSuit = trick[0].suit;
    let winner = 0;
    let winningCard = trick[0];

    for (let i = 1; i < trick.length; i++) {
      if (trick[i].compare(winningCard, ledSuit) > 0) {
        winningCard = trick[i];
        winner = i;
      }
    }

    return (leader + winner) % 4;
  }

  _endRound(room) {
    const bids = room.gameState.bidding.bids;
    const tricksWon = room.gameState.tricksWon;

    // Simple scoring
    const scores = bids.map((bid, i) => {
      if (bid === tricksWon[i]) return bid * 10;
      return bid > tricksWon[i] ? -(bid * 10) : tricksWon[i] * 10;
    });

    room.gameState.phase = 'round_end';
    this.gameState = room.gameState;

    setTimeout(() => {
      this.emit('roundEnd', { bids, tricksWon: [...this.tricksWon], scores });

      // Check game over (simplified)
      const totalScores = scores.reduce((acc, s, i) => {
        acc[i] = (acc[i] || 0) + s;
        return acc;
      }, [0, 0, 0, 0]);

      const maxScore = Math.max(...totalScores);
      if (maxScore >= 100) {
        const winner = totalScores.indexOf(maxScore);
        this.emit('gameOver', { winner, finalScores: totalScores });
      } else {
        // Start next round
        room.gameState.roundNumber++;
        room.gameState.phase = 'dealing';
        room.gameState.dealerIndex = (room.gameState.dealerIndex + 1) % 4;
        this.emit('gameStateUpdate', { gameState: room.gameState });
      }
    }, 1000);
  }

  sendChatMessage(text) {
    setTimeout(() => {
      this.emit('chatMessage', {
        playerId: this.playerId,
        playerName: this.playerName,
        text,
        timestamp: Date.now(),
      });
    }, 50);
  }

  disconnect() {
    this.leaveRoom();
    this.isConnected = false;
  }

  getPlayers() {
    return this.players;
  }

  getRoomId() {
    return this.roomId;
  }

  getPlayerId() {
    return this.playerId;
  }

  isPlayerHost() {
    return this.isHost;
  }
}

export default { MultiplayerManager, LocalMultiplayerManager, MESSAGE_TYPES };