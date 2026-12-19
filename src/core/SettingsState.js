/**
 * Settings State Management
 * Handles loading, saving, and managing game settings
 */
import { Storage } from '../utils/Storage.js';

export class SettingsState {
  constructor() {
    this._settings = Storage.getSettings();
    this._listeners = new Set();
  }

  get soundEnabled() { return this._settings.soundEnabled; }
  set soundEnabled(value) { this._settings.soundEnabled = value; this._saveAndNotify(); }

  get soundVolume() { return this._settings.soundVolume; }
  set soundVolume(value) { this._settings.soundVolume = value; this._saveAndNotify(); }

  get animationSpeed() { return this._settings.animationSpeed; }
  set animationSpeed(value) { this._settings.animationSpeed = value; this._saveAndNotify(); }

  get cardBack() { return this._settings.cardBack; }
  set cardBack(value) { this._settings.cardBack = value; this._saveAndNotify(); }

  get cardSize() { return this._settings.cardSize; }
  set cardSize(value) { this._settings.cardSize = value; this._saveAndNotify(); }

  get reduceMotion() { return this._settings.reduceMotion; }
  set reduceMotion(value) { this._settings.reduceMotion = value; this._saveAndNotify(); }

  get theme() { return this._settings.theme; }
  set theme(value) { this._settings.theme = value; this._saveAndNotify(); }

  get targetScore() { return this._settings.targetScore; }
  set targetScore(value) { this._settings.targetScore = value; this._saveAndNotify(); }

  get playerName() { return this._settings.playerName; }
  set playerName(value) { this._settings.playerName = value; this._saveAndNotify(); }

  get autoPlay() { return this._settings.autoPlay; }
  set autoPlay(value) { this._settings.autoPlay = value; this._saveAndNotify(); }

  get showHints() { return this._settings.showHints; }
  set showHints(value) { this._settings.showHints = value; this._saveAndNotify(); }

  _saveAndNotify() {
    Storage.saveSettings(this._settings);
    this._listeners.forEach(listener => listener(this._settings));
  }

  onSettingsChanged(listener) {
    this._listeners.add(listener);
  }

  offSettingsChanged(listener) {
    this._listeners.delete(listener);
  }

  toJSON() {
    return { ...this._settings };
  }
}

export default SettingsState;