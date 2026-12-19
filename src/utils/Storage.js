/**
 * LocalStorage wrapper for settings and statistics
 */
const STORAGE_KEYS = {
  SETTINGS: 'callbreak_settings',
  STATISTICS: 'callbreak_statistics',
  GAME_STATE: 'callbreak_game_state'
};

export class Storage {
  static getSettings() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return data ? JSON.parse(data) : Storage.getDefaultSettings();
    } catch { return Storage.getDefaultSettings(); }
  }

  static getDefaultSettings() {
    return {
      targetScore: 51,
      animationSpeed: 1.0,
      cardBack: 'default',
      soundEnabled: true,
      soundVolume: 0.5,
      autoPlay: false,
      showHints: true,
      theme: 'auto',
      reduceMotion: false,
      cardSize: 'medium',
      playerName: ''
    };
  }

  static saveSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      return true;
    } catch (e) { console.error('Save settings failed:', e); return false; }
  }

  static getStatistics() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.STATISTICS);
      return data ? JSON.parse(data) : Storage.getDefaultStatistics();
    } catch { return Storage.getDefaultStatistics(); }
  }

  static getDefaultStatistics() {
    return {
      gamesPlayed: 0,
      gamesWon: 0,
      totalRounds: 0,
      totalTricksWon: 0,
      nilAttempts: 0,
      nilSuccesses: 0,
      bidHistory: [],
      bestScore: 0,
      winStreak: 0,
      currentStreak: 0
    };
  }

  static saveStatistics(stats) {
    try {
      localStorage.setItem(STORAGE_KEYS.STATISTICS, JSON.stringify(stats));
      return true;
    } catch (e) { console.error('Save statistics failed:', e); return false; }
  }

  static saveGameState(state) {
    try {
      localStorage.setItem(STORAGE_KEYS.GAME_STATE, JSON.stringify(state));
      return true;
    } catch (e) { console.error('Save game state failed:', e); return false; }
  }

  static loadGameState() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.GAME_STATE);
      return data ? JSON.parse(data) : null;
    } catch { return null; }
  }

  static clearGameState() {
    localStorage.removeItem(STORAGE_KEYS.GAME_STATE);
  }

  static resetStatistics() {
    try {
      localStorage.setItem(STORAGE_KEYS.STATISTICS, JSON.stringify(Storage.getDefaultStatistics()));
      return true;
    } catch (e) { console.error('Reset statistics failed:', e); return false; }
  }
}

export default Storage;