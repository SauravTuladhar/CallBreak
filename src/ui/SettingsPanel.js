import { SettingsState } from '../core/SettingsState.js';

export class SettingsPanel {
  constructor(modalElement) {
    this.modal = modalElement;
    this.settings = new SettingsState();
    this._initUI();
  }

  _initUI() {
    // Sound controls
    this.soundEnabledToggle = this.modal.querySelector('#sound-enabled');
    this.soundVolumeSlider = this.modal.querySelector('#sound-volume');
    this.soundEnabledToggle.addEventListener('change', (e) => {
      this.settings.soundEnabled = e.target.checked;
      this._updateSoundSettings();
    });
    this.soundVolumeSlider.addEventListener('input', (e) => {
      this.settings.soundVolume = parseInt(e.target.value);
      this._updateSoundSettings();
    });

    // Card size options
    this.cardSizeOptions = this.modal.querySelectorAll('.card-size-option');
    this.cardSizeOptions.forEach(option => {
      option.addEventListener('click', () => {
        this.settings.cardSize = option.dataset.size;
        this._updateCardSize();
      });
    });

    // Reduce motion toggle
    this.reduceMotionToggle = this.modal.querySelector('#reduce-motion');
    this.reduceMotionToggle.addEventListener('change', (e) => {
      this.settings.reduceMotion = e.target.checked;
      this._updateMotionSettings();
    });

    // Player name
    this.playerNameInput = this.modal.querySelector('#player-name');
    this.playerNameInput.addEventListener('input', (e) => {
      this.settings.playerName = e.target.value;
    });

    // Reset stats button
    this.resetStatsBtn = this.modal.querySelector('#reset-stats');
    this.resetStatsBtn.addEventListener('click', () => {
      if (confirm('Reset all statistics? This cannot be undone.')) {
        Storage.resetStatistics();
        this._refreshStats();
      }
    });
  }

  _updateSoundSettings() {
    soundManager.setEnabled(this.settings.soundEnabled);
    soundManager.setVolume(this.settings.soundVolume);
    localStorage.setItem('settings', JSON.stringify(this.settings.toJSON()));
  }

  _updateCardSize() {
    document.documentElement.classList.remove('card-size-small', 'card-size-medium', 'card-size-large');
    document.documentElement.classList.add(`card-size-${this.settings.cardSize}`);
    localStorage.setItem('settings', JSON.stringify(this.settings.toJSON()));
  }

  _updateMotionSettings() {
    document.documentElement.classList.toggle('reduce-motion', this.settings.reduceMotion);
    localStorage.setItem('settings', JSON.stringify(this.settings.toJSON()));
  }

  _refreshStats() {
    const stats = Storage.getStatistics();
    // Update UI elements
    this.modal.querySelector('#stat-games-played').textContent = stats.gamesPlayed;
    // ... other stats updates ...
  }

  show() {
    this.modal.style.display = 'block';
  }

  hide() {
    this.modal.style.display = 'none';
  }

  getSettings() {
    return this.settings.toJSON();
  }
}