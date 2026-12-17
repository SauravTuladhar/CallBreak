/**
 * Settings Panel - Game configuration
 */
import { EventEmitter } from '../utils/EventEmitter.js';
import { Storage } from '../utils/Storage.js';
import { soundManager } from '../utils/SoundManager.js';

export class SettingsPanel extends EventEmitter {
  constructor(container) {
    super();
    this.container = container;
    this.settings = Storage.getSettings();
    this._createUI();
    this._bindEvents();
    this._loadSettings();
  }

  _createUI() {
    this.container.innerHTML = `
      <div class="settings-panel" style="display:none;" role="dialog" aria-labelledby="settings-title" aria-modal="true">
        <div class="settings-header">
          <h3 id="settings-title">Settings</h3>
          <button class="btn-icon" id="btn-close-settings" title="Close" aria-label="Close settings">×</button>
        </div>

        <div class="settings-tabs" role="tablist" aria-label="Settings categories">
          <button class="settings-tab active" role="tab" aria-selected="true" aria-controls="tab-game" id="tab-btn-game">🎮 Game</button>
          <button class="settings-tab" role="tab" aria-selected="false" aria-controls="tab-audio" id="tab-btn-audio">🔊 Audio</button>
          <button class="settings-tab" role="tab" aria-selected="false" aria-controls="tab-display" id="tab-btn-display">🎨 Display</button>
          <button class="settings-tab" role="tab" aria-selected="false" aria-controls="tab-gameplay" id="tab-btn-gameplay">🎯 Gameplay</button>
          <button class="settings-tab" role="tab" aria-selected="false" aria-controls="tab-data" id="tab-btn-data">💾 Data</button>
        </div>

        <div class="settings-panels">
          <!-- Game Settings -->
          <div class="settings-panel-content active" id="tab-game" role="tabpanel" aria-labelledby="tab-btn-game">
            <div class="setting-group">
              <h4>Scoring</h4>
              <div class="setting-row">
                <label for="target-score">Target Score</label>
                <div class="input-with-slider">
                  <input type="number" id="target-score" min="10" max="200" value="51" aria-describedby="target-hint">
                  <input type="range" id="target-slider" min="10" max="200" step="1" value="51" aria-hidden="true">
                </div>
                <span id="target-hint" class="setting-hint">First team to reach this score wins</span>
              </div>
            </div>

            <div class="setting-group">
              <h4>Animations</h4>
              <div class="setting-row">
                <label for="animation-speed">Animation Speed</label>
                <div class="input-with-slider">
                  <input type="range" id="animation-speed" min="0.5" max="2" step="0.1" value="1" aria-describedby="anim-hint">
                  <span id="animation-speed-value" class="slider-value" aria-hidden="true">1.0x</span>
                </div>
                <span id="anim-hint" class="setting-hint">Adjust how fast cards deal, play, and animate</span>
              </div>
              <div class="setting-row">
                <label>
                  <input type="checkbox" id="reduce-motion" value="1"> Reduce Motion (Accessibility)
                </label>
              </div>
            </div>
          </div>

          <!-- Audio Settings -->
          <div class="settings-panel-content" id="tab-audio" role="tabpanel" aria-labelledby="tab-btn-audio" hidden>
            <div class="setting-group">
              <h4>Sound Effects</h4>
              <div class="setting-row">
                <label class="checkbox-label">
                  <input type="checkbox" id="sound-enabled" checked>
                  <span class="checkbox-custom"></span>
                  <span class="checkbox-text">Enable Sound Effects</span>
                </label>
              </div>
              <div class="setting-row">
                <label for="sound-volume">Master Volume</label>
                <div class="input-with-slider">
                  <input type="range" id="sound-volume" min="0" max="1" step="0.05" value="0.5" aria-describedby="vol-hint">
                  <span id="sound-volume-value" class="slider-value" aria-hidden="true">50%</span>
                </div>
                <span id="vol-hint" class="setting-hint">Overall volume for all game sounds</span>
              </div>
              <div class="setting-row">
                <button class="btn btn-ghost btn-small" id="btn-test-sound">Test Sound</button>
              </div>
            </div>
          </div>

          <!-- Display Settings -->
          <div class="settings-panel-content" id="tab-display" role="tabpanel" aria-labelledby="tab-btn-display" hidden>
            <div class="setting-group">
              <h4>Theme</h4>
              <div class="setting-row">
                <label for="theme">Color Theme</label>
                <select id="theme" aria-describedby="theme-hint">
                  <option value="auto">Auto (System Preference)</option>
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                  <option value="high-contrast">High Contrast</option>
                </select>
                <span id="theme-hint" class="setting-hint">Choose your preferred color scheme</span>
              </div>
            </div>

            <div class="setting-group">
              <h4>Card Appearance</h4>
              <div class="setting-row">
                <label for="card-back">Card Back Design</label>
                <select id="card-back" aria-describedby="cardback-hint">
                  <option value="default">Classic</option>
                  <option value="pattern">Pattern</option>
                  <option value="minimal">Minimal</option>
                </select>
                <span id="cardback-hint" class="setting-hint">Back design for face-down cards</span>
              </div>
              <div class="setting-row">
                <label for="card-size">Card Size</label>
                <select id="card-size">
                  <option value="small">Small</option>
                  <option value="medium" selected>Medium</option>
                  <option value="large">Large</option>
                </select>
              </div>
              <div class="setting-row">
                <label>
                  <input type="checkbox" id="show-card-indices" checked> Show Card Indices (Corner Values)
                </label>
              </div>
            </div>
          </div>

          <!-- Gameplay Settings -->
          <div class="settings-panel-content" id="tab-gameplay" role="tabpanel" aria-labelledby="tab-btn-gameplay" hidden>
            <div class="setting-group">
              <h4>Assistance</h4>
              <div class="setting-row">
                <label class="checkbox-label">
                  <input type="checkbox" id="show-hints" checked>
                  <span class="checkbox-custom"></span>
                  <span class="checkbox-text">Show Bid Hints</span>
                </label>
                <span class="setting-hint">Get suggestions during bidding phase</span>
              </div>
              <div class="setting-row">
                <label class="checkbox-label">
                  <input type="checkbox" id="confirm-bid">
                  <span class="checkbox-custom"></span>
                  <span class="checkbox-text">Confirm Bid Before Submitting</span>
                </label>
                <span class="setting-hint">Require confirmation button press for bids</span>
              </div>
              <div class="setting-row">
                <label class="checkbox-label">
                  <input type="checkbox" id="show-valid-plays" checked>
                  <span class="checkbox-custom"></span>
                  <span class="checkbox-text">Highlight Valid Plays</span>
                </label>
                <span class="setting-hint">Show which cards you can legally play</span>
              </div>
              <div class="setting-row">
                <label class="checkbox-label">
                  <input type="checkbox" id="auto-play-single" value="1">
                  <span class="checkbox-custom"></span>
                  <span class="checkbox-text">Auto-play When Only One Option</span>
                </label>
                <span class="setting-hint">Automatically play if only one valid card</span>
              </div>
            </div>

            <div class="setting-group">
              <h4>AI Difficulty</h4>
              <div class="setting-row">
                <label for="ai-difficulty-east">East (Right)</label>
                <select id="ai-difficulty-east">
                  <option value="easy">Easy</option>
                  <option value="medium" selected>Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div class="setting-row">
                <label for="ai-difficulty-opponent">Opponent (Top)</label>
                <select id="ai-difficulty-opponent">
                  <option value="easy">Easy</option>
                  <option value="medium" selected>Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div class="setting-row">
                <label for="ai-difficulty-west">West (Left)</label>
                <select id="ai-difficulty-west">
                  <option value="easy">Easy</option>
                  <option value="medium" selected>Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Data Settings -->
          <div class="settings-panel-content" id="tab-data" role="tabpanel" aria-labelledby="tab-btn-data" hidden>
            <div class="setting-group">
              <h4>Statistics & Data</h4>
              <div class="setting-row">
                <button class="btn btn-secondary" id="btn-export-data">Export Game Data</button>
                <button class="btn btn-secondary" id="btn-import-data">Import Game Data</button>
              </div>
              <div class="setting-row">
                <button class="btn btn-warning" id="btn-reset-stats">Reset Statistics</button>
                <span class="setting-hint">Keeps settings, clears win/loss records</span>
              </div>
              <div class="setting-row">
                <button class="btn btn-danger" id="btn-clear-data">Clear All Data</button>
                <span class="setting-hint">Removes everything including settings</span>
              </div>
            </div>

            <div class="setting-group">
              <h4>Debug</h4>
              <div class="setting-row">
                <label class="checkbox-label">
                  <input type="checkbox" id="debug-mode">
                  <span class="checkbox-custom"></span>
                  <span class="checkbox-text">Debug Mode</span>
                </label>
                <span class="setting-hint">Show console logs and debug info</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.elements = {
      root: this.container.querySelector('.settings-panel'),
      tabs: this.container.querySelectorAll('.settings-tab'),
      panels: this.container.querySelectorAll('.settings-panel-content'),

      // Game tab
      targetScore: this.container.querySelector('#target-score'),
      targetSlider: this.container.querySelector('#target-slider'),
      animationSpeed: this.container.querySelector('#animation-speed'),
      animationSpeedValue: this.container.querySelector('#animation-speed-value'),
      reduceMotion: this.container.querySelector('#reduce-motion'),

      // Audio tab
      soundEnabled: this.container.querySelector('#sound-enabled'),
      soundVolume: this.container.querySelector('#sound-volume'),
      soundVolumeValue: this.container.querySelector('#sound-volume-value'),
      btnTestSound: this.container.querySelector('#btn-test-sound'),

      // Display tab
      theme: this.container.querySelector('#theme'),
      cardBack: this.container.querySelector('#card-back'),
      cardSize: this.container.querySelector('#card-size'),
      showCardIndices: this.container.querySelector('#show-card-indices'),

      // Gameplay tab
      showHints: this.container.querySelector('#show-hints'),
      confirmBid: this.container.querySelector('#confirm-bid'),
      showValidPlays: this.container.querySelector('#show-valid-plays'),
      autoPlaySingle: this.container.querySelector('#auto-play-single'),
      aiDifficultyEast: this.container.querySelector('#ai-difficulty-east'),
      aiDifficultyOpponent: this.container.querySelector('#ai-difficulty-opponent'),
      aiDifficultyWest: this.container.querySelector('#ai-difficulty-west'),

      // Data tab
      btnExportData: this.container.querySelector('#btn-export-data'),
      btnImportData: this.container.querySelector('#btn-import-data'),
      btnResetStats: this.container.querySelector('#btn-reset-stats'),
      btnClearData: this.container.querySelector('#btn-clear-data'),
      debugMode: this.container.querySelector('#debug-mode'),

      // Common
      btnClose: this.container.querySelector('#btn-close-settings')
    };
  }

  _bindEvents() {
    // Tab switching
    this.elements.tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => this._switchTab(index));
    });

    // Game tab
    this.elements.targetScore.addEventListener('input', (e) => {
      this.elements.targetSlider.value = e.target.value;
      this._save();
    });
    this.elements.targetSlider.addEventListener('input', (e) => {
      this.elements.targetScore.value = e.target.value;
      this._save();
    });
    this.elements.animationSpeed.addEventListener('input', (e) => {
      this.elements.animationSpeedValue.textContent = `${parseFloat(e.target.value).toFixed(1)}x`;
      this._save();
    });
    this.elements.reduceMotion.addEventListener('change', () => this._save());

    // Audio tab
    this.elements.soundEnabled.addEventListener('change', (e) => {
      soundManager.setEnabled(e.target.checked);
      this._save();
    });
    this.elements.soundVolume.addEventListener('input', (e) => {
      this.elements.soundVolumeValue.textContent = `${Math.round(e.target.value * 100)}%`;
      soundManager.setVolume(e.target.value);
      this._save();
    });
    this.elements.btnTestSound.addEventListener('click', () => soundManager.playBid());

    // Display tab
    this.elements.theme.addEventListener('change', () => {
      this._applyTheme(this.elements.theme.value);
      this._save();
    });
    this.elements.cardBack.addEventListener('change', () => {
      this.emit('cardBackChanged', this.elements.cardBack.value);
      this._save();
    });
    this.elements.cardSize.addEventListener('change', () => this._save());
    this.elements.showCardIndices.addEventListener('change', () => this._save());

    // Gameplay tab
    this.elements.showHints.addEventListener('change', () => this._save());
    this.elements.confirmBid.addEventListener('change', () => this._save());
    this.elements.showValidPlays.addEventListener('change', () => this._save());
    this.elements.autoPlaySingle.addEventListener('change', () => this._save());
    this.elements.aiDifficultyEast.addEventListener('change', () => this._save());
    this.elements.aiDifficultyOpponent.addEventListener('change', () => this._save());
    this.elements.aiDifficultyWest.addEventListener('change', () => this._save());

    // Data tab
    this.elements.btnExportData.addEventListener('click', () => this._exportData());
    this.elements.btnImportData.addEventListener('click', () => this._importData());
    this.elements.btnResetStats.addEventListener('click', () => this._resetStats());
    this.elements.btnClearData.addEventListener('click', () => this._clearData());
    this.elements.debugMode.addEventListener('change', () => this._save());

    // Common
    this.elements.btnClose.addEventListener('click', () => this.hide());

    // Keyboard navigation for tabs
    this.container.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const activeIndex = Array.from(this.elements.tabs).findIndex(t => t.classList.contains('active'));
        let newIndex = activeIndex + (e.key === 'ArrowRight' ? 1 : -1);
        if (newIndex >= this.elements.tabs.length) newIndex = 0;
        if (newIndex < 0) newIndex = this.elements.tabs.length - 1;
        this._switchTab(newIndex);
        this.elements.tabs[newIndex].focus();
      }
    });
  }

  _switchTab(index) {
    this.elements.tabs.forEach((tab, i) => {
      const isActive = i === index;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', isActive);
    });
    this.elements.panels.forEach((panel, i) => {
      const isActive = i === index;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    });
  }

  _loadSettings() {
    const s = this.settings;

    // Game tab
    this.elements.targetScore.value = s.targetScore || 51;
    this.elements.targetSlider.value = s.targetScore || 51;
    this.elements.animationSpeed.value = s.animationSpeed || 1.0;
    this.elements.animationSpeedValue.textContent = `${(s.animationSpeed || 1.0).toFixed(1)}x`;
    this.elements.reduceMotion.checked = s.reduceMotion || false;

    // Audio tab
    this.elements.soundEnabled.checked = s.soundEnabled !== false;
    this.elements.soundVolume.value = s.soundVolume || 0.5;
    this.elements.soundVolumeValue.textContent = `${Math.round((s.soundVolume || 0.5) * 100)}%`;
    soundManager.setEnabled(s.soundEnabled !== false);
    soundManager.setVolume(s.soundVolume || 0.5);

    // Display tab
    this.elements.theme.value = s.theme || 'auto';
    this.elements.cardBack.value = s.cardBack || 'default';
    this.elements.cardSize.value = s.cardSize || 'medium';
    this.elements.showCardIndices.checked = s.showCardIndices !== false;
    this._applyTheme(s.theme || 'auto');

    // Gameplay tab
    this.elements.showHints.checked = s.showHints !== false;
    this.elements.confirmBid.checked = s.confirmBid || false;
    this.elements.showValidPlays.checked = s.showValidPlays !== false;
    this.elements.autoPlaySingle.checked = s.autoPlaySingle || false;
    this.elements.aiDifficultyEast.value = s.aiDifficultyEast || 'medium';
    this.elements.aiDifficultyOpponent.value = s.aiDifficultyOpponent || 'medium';
    this.elements.aiDifficultyWest.value = s.aiDifficultyWest || 'medium';

    // Data tab
    this.elements.debugMode.checked = s.debugMode || false;
  }

  _applyTheme(theme) {
    if (theme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  _save() {
    this.settings = {
      // Game
      targetScore: parseInt(this.elements.targetScore.value),
      animationSpeed: parseFloat(this.elements.animationSpeed.value),
      reduceMotion: this.elements.reduceMotion.checked,

      // Audio
      soundEnabled: this.elements.soundEnabled.checked,
      soundVolume: parseFloat(this.elements.soundVolume.value),

      // Display
      theme: this.elements.theme.value,
      cardBack: this.elements.cardBack.value,
      cardSize: this.elements.cardSize.value,
      showCardIndices: this.elements.showCardIndices.checked,

      // Gameplay
      showHints: this.elements.showHints.checked,
      confirmBid: this.elements.confirmBid.checked,
      showValidPlays: this.elements.showValidPlays.checked,
      autoPlaySingle: this.elements.autoPlaySingle.checked,
      aiDifficultyEast: this.elements.aiDifficultyEast.value,
      aiDifficultyOpponent: this.elements.aiDifficultyOpponent.value,
      aiDifficultyWest: this.elements.aiDifficultyWest.value,

      // Data
      debugMode: this.elements.debugMode.checked
    };
    Storage.saveSettings(this.settings);
    this.emit('settingsChanged', this.settings);
  }

  _resetStats() {
    if (confirm('Reset all statistics? This cannot be undone.')) {
      Storage.saveStatistics(Storage.getDefaultStatistics());
      this.emit('statsReset');
    }
  }

  _clearData() {
    if (confirm('Clear ALL game data including settings and statistics? This cannot be undone.')) {
      localStorage.clear();
      location.reload();
    }
  }

  _exportData() {
    const data = {
      settings: Storage.getSettings(),
      statistics: Storage.getStatistics(),
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `callbreak-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  _importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (data.settings) Storage.saveSettings(data.settings);
          if (data.statistics) Storage.saveStatistics(data.statistics);
          alert('Data imported successfully! Reloading...');
          location.reload();
        } catch (err) {
          alert('Invalid backup file: ' + err.message);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  show() { this.elements.root.style.display = 'block'; }
  hide() { this.elements.root.style.display = 'none'; }
  toggle() { this.elements.root.style.display === 'none' ? this.show() : this.hide(); }

  getSettings() { return { ...this.settings }; }

  destroy() {
    this.container.innerHTML = '';
  }
}

export default SettingsPanel;