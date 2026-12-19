/**
 * Settings Panel - Game settings modal
 */
import { SettingsState } from '../core/SettingsState.js';
import { Storage } from '../utils/Storage.js';
import { EventEmitter } from '../utils/EventEmitter.js';
import { soundManager } from '../utils/SoundManager.js';

export class SettingsPanel extends EventEmitter {
  constructor(modalElement) {
    super();
    this.modal = modalElement;
    this.settings = new SettingsState();
    this._createUI();
    this._bindEvents();
    this._populateValues();
  }

  _createUI() {
    this.modal.innerHTML = `
      <div class="settings-modal" style="display:none;" role="dialog" aria-labelledby="settings-title" aria-modal="true">
        <div class="modal-overlay"></div>
        <div class="modal-content">
          <div class="modal-header">
            <h3 id="settings-title">Settings</h3>
            <button class="btn-icon" id="btn-close-settings" title="Close" aria-label="Close settings">[X]</button>
          </div>
          <div class="modal-body">
            <section class="settings-section">
              <h4>Audio</h4>
              <div class="setting-row">
                <label for="sound-enabled">Sound Effects</label>
                <input type="checkbox" id="sound-enabled" role="switch">
              </div>
              <div class="setting-row">
                <label for="sound-volume">Volume</label>
                <input type="range" id="sound-volume" min="0" max="100" value="50" aria-valuemin="0" aria-valuemax="100">
                <span id="volume-value">50%</span>
              </div>
            </section>

            <section class="settings-section">
              <h4>Display</h4>
              <div class="setting-row">
                <label>Card Size</label>
                <div class="card-size-options" role="radiogroup" aria-label="Card size">
                  <button type="button" class="card-size-option" data-size="small" role="radio" aria-checked="false">Small</button>
                  <button type="button" class="card-size-option" data-size="medium" role="radio" aria-checked="false">Medium</button>
                  <button type="button" class="card-size-option" data-size="large" role="radio" aria-checked="false">Large</button>
                </div>
              </div>
              <div class="setting-row">
                <label for="reduce-motion">Reduce Motion</label>
                <input type="checkbox" id="reduce-motion" role="switch">
              </div>
              <div class="setting-row">
                <label>Theme</label>
                <select id="theme-select" aria-label="Theme">
                  <option value="auto">Auto (System)</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="high-contrast">High Contrast</option>
                </select>
              </div>
            </section>

            <section class="settings-section">
              <h4>Gameplay</h4>
              <div class="setting-row">
                <label for="target-score">Target Score</label>
                <input type="number" id="target-score" min="10" max="200" value="51" step="1">
              </div>
              <div class="setting-row">
                <label for="player-name">Player Name</label>
                <input type="text" id="player-name" maxlength="20" placeholder="Enter your name">
              </div>
              <div class="setting-row">
                <label for="auto-play">Auto Play (AI)</label>
                <input type="checkbox" id="auto-play" role="switch">
              </div>
              <div class="setting-row">
                <label for="show-hints">Show Hints</label>
                <input type="checkbox" id="show-hints" role="switch">
              </div>
            </section>

            <section class="settings-section">
              <h4>Statistics</h4>
              <button class="btn btn-danger" id="reset-stats">Reset Statistics</button>
            </section>
          </div>
        </div>
      </div>
    `;

    this.elements = {
      root: this.modal.querySelector('.settings-modal'),
      overlay: this.modal.querySelector('.modal-overlay'),
      btnClose: this.modal.querySelector('#btn-close-settings'),
      soundEnabled: this.modal.querySelector('#sound-enabled'),
      soundVolume: this.modal.querySelector('#sound-volume'),
      volumeValue: this.modal.querySelector('#volume-value'),
      cardSizeOptions: this.modal.querySelectorAll('.card-size-option'),
      reduceMotion: this.modal.querySelector('#reduce-motion'),
      themeSelect: this.modal.querySelector('#theme-select'),
      targetScore: this.modal.querySelector('#target-score'),
      playerName: this.modal.querySelector('#player-name'),
      autoPlay: this.modal.querySelector('#auto-play'),
      showHints: this.modal.querySelector('#show-hints'),
      resetStatsBtn: this.modal.querySelector('#reset-stats')
    };
  }

  _bindEvents() {
    // Close modal
    this.elements.overlay.addEventListener('click', () => this.hide());
    this.elements.btnClose.addEventListener('click', () => this.hide());

    // Sound settings
    this.elements.soundEnabled.addEventListener('change', (e) => {
      this.settings.soundEnabled = e.target.checked;
      this.emit('settingsChanged', this.settings.toJSON());
    });

    this.elements.soundVolume.addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.settings.soundVolume = value / 100;
      this.elements.volumeValue.textContent = `${value}%`;
      this.emit('settingsChanged', this.settings.toJSON());
    });

    // Card size options
    this.elements.cardSizeOptions.forEach(option => {
      option.addEventListener('click', () => {
        this.settings.cardSize = option.dataset.size;
        this._updateCardSizeSelection();
        this.emit('settingsChanged', this.settings.toJSON());
      });
    });

    // Reduce motion
    this.elements.reduceMotion.addEventListener('change', (e) => {
      this.settings.reduceMotion = e.target.checked;
      this.emit('settingsChanged', this.settings.toJSON());
    });

    // Theme
    this.elements.themeSelect.addEventListener('change', (e) => {
      this.settings.theme = e.target.value;
      this.emit('settingsChanged', this.settings.toJSON());
    });

    // Card back - we don't have a UI for this, but we'll emit the event if needed
    // The main app handles cardBackChanged via settingsChanged

    // Target score
    this.elements.targetScore.addEventListener('change', (e) => {
      this.settings.targetScore = parseInt(e.target.value) || 51;
      this.emit('settingsChanged', this.settings.toJSON());
    });

    // Player name
    this.elements.playerName.addEventListener('input', (e) => {
      this.settings.playerName = e.target.value;
      this.emit('settingsChanged', this.settings.toJSON());
    });

    // Auto play
    this.elements.autoPlay.addEventListener('change', (e) => {
      this.settings.autoPlay = e.target.checked;
      this.emit('settingsChanged', this.settings.toJSON());
    });

    // Show hints
    this.elements.showHints.addEventListener('change', (e) => {
      this.settings.showHints = e.target.checked;
      this.emit('settingsChanged', this.settings.toJSON());
    });

    // Reset stats
    this.elements.resetStatsBtn.addEventListener('click', () => {
      if (confirm('Reset all statistics? This cannot be undone.')) {
        Storage.resetStatistics();
        this.emit('statsReset');
      }
    });

    // ESC key to close
    this._escHandler = (e) => { if (e.key === 'Escape') this.hide(); };
    document.addEventListener('keydown', this._escHandler);
  }

  _populateValues() {
    const s = this.settings.toJSON();
    this.elements.soundEnabled.checked = s.soundEnabled;
    this.elements.soundVolume.value = Math.round(s.soundVolume * 100);
    this.elements.volumeValue.textContent = `${Math.round(s.soundVolume * 100)}%`;
    this.elements.reduceMotion.checked = s.reduceMotion || false;
    this.elements.themeSelect.value = s.theme || 'auto';
    this.elements.targetScore.value = s.targetScore || 51;
    this.elements.playerName.value = s.playerName || '';
    this.elements.autoPlay.checked = s.autoPlay || false;
    this.elements.showHints.checked = s.showHints !== false;
    this._updateCardSizeSelection();
  }

  _updateCardSizeSelection() {
    const size = this.settings.cardSize || 'medium';
    this.elements.cardSizeOptions.forEach(option => {
      const isSelected = option.dataset.size === size;
      option.classList.toggle('active', isSelected);
      option.setAttribute('aria-checked', isSelected);
    });
    document.documentElement.classList.remove('card-size-small', 'card-size-medium', 'card-size-large');
    document.documentElement.classList.add(`card-size-${size}`);
  }

  show() {
    this._populateValues();
    this.elements.root.style.display = 'flex';
    requestAnimationFrame(() => {
      this.elements.root.classList.add('show');
    });
  }

  hide() {
    this.elements.root.classList.remove('show');
    setTimeout(() => {
      this.elements.root.style.display = 'none';
    }, 200);
  }

  getSettings() {
    return this.settings.toJSON();
  }

  destroy() {
    document.removeEventListener('keydown', this._escHandler);
    this.modal.innerHTML = '';
  }
}

export default SettingsPanel;