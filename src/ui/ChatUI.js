/**
 * Chat UI - Local and network chat
 */
import { EventEmitter } from '../utils/EventEmitter.js';

export class ChatUI extends EventEmitter {
  constructor(container, gameState) {
    super();
    this.container = container;
    this.gameState = gameState;
    this.messages = [];
    this._createUI();
    this._bindEvents();
  }

  _createUI() {
    this.container.innerHTML = `
      <div class="chat-ui" style="display:none;">
        <div class="chat-header">
          <h3>Chat</h3>
          <button class="btn-icon" id="btn-close-chat" title="Close">x</button>
        </div>
        <div class="chat-messages" id="chat-messages"></div>
        <div class="chat-input-area">
          <input type="text" id="chat-input" placeholder="Type a message..." maxlength="200" />
          <button class="btn btn-primary" id="btn-send-chat">Send</button>
        </div>
      </div>
    `;

    this.elements = {
      root: this.container.querySelector('.chat-ui'),
      messages: this.container.querySelector('#chat-messages'),
      input: this.container.querySelector('#chat-input'),
      btnSend: this.container.querySelector('#btn-send-chat'),
      btnClose: this.container.querySelector('#btn-close-chat')
    };
  }

  _bindEvents() {
    this.elements.btnSend.addEventListener('click', () => this._sendMessage());
    this.elements.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._sendMessage();
      if (e.key === 'Escape') this.hide();
    });
    this.elements.btnClose.addEventListener('click', () => this.hide());
  }

  setGameState(gameState) {
    this.gameState = gameState;
    if (this.gameState) {
      this.gameState.on('chatMessage', (data) => this._addMessage(data));
    }
  }

  _sendMessage() {
    const text = this.elements.input.value.trim();
    if (!text) return;

    // Local message
    this._addMessage({
      player: 0,
      playerName: this.gameState.players[0] || 'You',
      text,
      time: new Date(),
      local: true
    });

    this.elements.input.value = '';

    // Emit for network sync
    this.emit('sendMessage', { text, player: 0 });
  }

  _addMessage(data) {
    const msgEl = document.createElement('div');
    msgEl.className = `chat-message ${data.local ? 'local' : ''} ${data.player === 0 ? 'self' : ''}`;

    const time = data.time instanceof Date ? data.time : new Date(data.time);
    const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    msgEl.innerHTML = `
      <span class="msg-sender">${data.playerName}</span>
      <span class="msg-text">${this._escapeHtml(data.text)}</span>
      <span class="msg-time">${timeStr}</span>
    `;

    this.elements.messages.appendChild(msgEl);
    this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
    this.messages.push(data);

    // Limit message history
    if (this.messages.length > 100) {
      this.messages.shift();
      if (this.elements.messages.firstChild) {
        this.elements.messages.firstChild.remove();
      }
    }
  }

  _escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  show() { this.elements.root.style.display = 'flex'; }
  hide() { this.elements.root.style.display = 'none'; }
  toggle() { this.elements.root.style.display === 'none' ? this.show() : this.hide(); }

  receiveNetworkMessage(data) {
    this._addMessage({ ...data, local: false });
  }

  destroy() {
    this.gameState.off('chatMessage');
    this.container.innerHTML = '';
  }
}

export default ChatUI;