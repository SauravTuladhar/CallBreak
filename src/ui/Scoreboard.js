/**
 * Scoreboard UI - Shows current and cumulative scores
 */
import { EventEmitter } from '../utils/EventEmitter.js';
import { soundManager } from '../utils/SoundManager.js';

export class Scoreboard extends EventEmitter {
  constructor(container, gameState) {
    super();
    this.container = container;
    this.gameState = gameState;
    this._timeouts = new Set();
    this._eventListeners = new Map();
    this._createUI();
    this._bindEvents();
  }

  _createUI() {
    this.container.innerHTML = `
      <div class="scoreboard" role="dialog" aria-labelledby="scoreboard-title" aria-modal="true">
        <div class="scoreboard-header">
          <h3 id="scoreboard-title">Scores</h3>
          <button class="btn-icon" id="btn-close-scoreboard" title="Close" aria-label="Close scoreboard">x</button>
        </div>

        <div class="scoreboard-summary">
          <div class="player-summary player-0">
            <div class="player-icon" aria-hidden="true">[USER]</div>
            <div class="player-info">
              <span class="player-name">You</span>
              <span class="player-score" id="player0-total">0</span>
            </div>
            <span class="player-lead" id="player0-lead" aria-hidden="true"></span>
          </div>

          <div class="player-summary player-1">
            <span class="player-lead" id="player1-lead" aria-hidden="true"></span>
            <div class="player-info">
              <span class="player-name">East</span>
              <span class="player-score" id="player1-total">0</span>
            </div>
            <div class="player-icon" aria-hidden="true">?</div>
          </div>

          <div class="player-summary player-2">
            <div class="player-icon" aria-hidden="true">?</div>
            <div class="player-info">
              <span class="player-name">Opponent (Top)</span>
              <span class="player-score" id="player2-total">0</span>
            </div>
            <span class="player-lead" id="player2-lead" aria-hidden="true"></span>
          </div>

          <div class="player-summary player-3">
            <span class="player-lead" id="player3-lead" aria-hidden="true"></span>
            <div class="player-info">
              <span class="player-name">West</span>
              <span class="player-score" id="player3-total">0</span>
            </div>
            <div class="player-icon" aria-hidden="true">?</div>
          </div>
        </div>

        <div class="scoreboard-players" id="scoreboard-players">
          <div class="player-detail player-0" id="player0-detail">
            <div class="player-detail-header">
              <span class="player-name">You</span>
              <span class="player-total" id="player0-total-detail">0</span>
            </div>
            <div class="player-stats">
              <div class="player-stat-row">
                <span class="stat-label">Round Score</span>
                <span class="stat-value player-round" data-player="0">0</span>
              </div>
              <div class="player-stat-row">
                <span class="stat-label">Total Score</span>
                <span class="stat-value player-cumulative" data-player="0">0</span>
              </div>
            </div>
          </div>
          <div class="player-detail player-1" id="player1-detail">
            <div class="player-detail-header">
              <span class="player-name">East</span>
              <span class="player-total" id="player1-total-detail">0</span>
            </div>
            <div class="player-stats">
              <div class="player-stat-row">
                <span class="stat-label">Round Score</span>
                <span class="stat-value player-round" data-player="1">0</span>
              </div>
              <div class="player-stat-row">
                <span class="stat-label">Total Score</span>
                <span class="stat-value player-cumulative" data-player="1">0</span>
              </div>
            </div>
          </div>
          <div class="player-detail player-2" id="player2-detail">
            <div class="player-detail-header">
              <span class="player-name">Opponent (Top)</span>
              <span class="player-total" id="player2-total-detail">0</span>
            </div>
            <div class="player-stats">
              <div class="player-stat-row">
                <span class="stat-label">Round Score</span>
                <span class="stat-value player-round" data-player="2">0</span>
              </div>
              <div class="player-stat-row">
                <span class="stat-label">Total Score</span>
                <span class="stat-value player-cumulative" data-player="2">0</span>
              </div>
            </div>
          </div>
          <div class="player-detail player-3" id="player3-detail">
            <div class="player-detail-header">
              <span class="player-name">West</span>
              <span class="player-total" id="player3-total-detail">0</span>
            </div>
            <div class="player-stats">
              <div class="player-stat-row">
                <span class="stat-label">Round Score</span>
                <span class="stat-value player-round" data-player="3">0</span>
              </div>
              <div class="player-stat-row">
                <span class="stat-label">Total Score</span>
                <span class="stat-value player-cumulative" data-player="3">0</span>
              </div>
            </div>
          </div>
        </div>

        <div class="scoreboard-rounds" id="round-history">
          <div class="rounds-header">
            <h4>Round History</h4>
            <button class="btn btn-small btn-ghost" id="btn-clear-history" title="Clear history">Clear</button>
          </div>
          <div class="rounds-list" role="list" aria-label="Round history"></div>
        </div>

        <div class="scoreboard-target">
          <label for="target-input">Target Score</label>
          <input type="number" id="target-input" min="10" max="200" value="51" aria-describedby="target-hint">
          <span id="target-hint" class="visually-hidden">Current target: 51 points</span>
          <button class="btn btn-small" id="btn-set-target">Set Target</button>
        </div>
      </div>
    `;

    this.elements = {
      root: this.container.querySelector('.scoreboard'),
      playerTotals: {
        0: this.container.querySelector('#player0-total'),
        1: this.container.querySelector('#player1-total'),
        2: this.container.querySelector('#player2-total'),
        3: this.container.querySelector('#player3-total')
      },
      playerTotalDetails: {
        0: this.container.querySelector('#player0-total-detail'),
        1: this.container.querySelector('#player1-total-detail'),
        2: this.container.querySelector('#player2-total-detail'),
        3: this.container.querySelector('#player3-total-detail')
      },
      playerLeads: {
        0: this.container.querySelector('#player0-lead'),
        1: this.container.querySelector('#player1-lead'),
        2: this.container.querySelector('#player2-lead'),
        3: this.container.querySelector('#player3-lead')
      },
      playerRoundScores: {
        0: this.container.querySelector('#player0-detail .player-round'),
        1: this.container.querySelector('#player1-detail .player-round'),
        2: this.container.querySelector('#player2-detail .player-round'),
        3: this.container.querySelector('#player3-detail .player-round')
      },
      playerCumulativeScores: {
        0: this.container.querySelector('#player0-detail .player-cumulative'),
        1: this.container.querySelector('#player1-detail .player-cumulative'),
        2: this.container.querySelector('#player2-detail .player-cumulative'),
        3: this.container.querySelector('#player3-detail .player-cumulative')
      },
      roundsList: this.container.querySelector('.rounds-list'),
      targetInput: this.container.querySelector('#target-input'),
      btnSetTarget: this.container.querySelector('#btn-set-target'),
      btnClose: this.container.querySelector('#btn-close-scoreboard'),
      btnClearHistory: this.container.querySelector('#btn-clear-history')
    };
  }

  _bindEvents() {
    this.elements.btnSetTarget.addEventListener('click', () => this._setTarget());
    this._eventListeners.set('set-target', () => this._setTarget());

    this.elements.btnClose.addEventListener('click', () => this.hide());
    this._eventListeners.set('close', () => this.hide());

    this.elements.btnClearHistory.addEventListener('click', () => this._clearHistory());
    this._eventListeners.set('clear-history', () => this._clearHistory());

    this.elements.targetInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._setTarget();
    });
    this._eventListeners.set('target-input-keydown', (e) => {
      if (e.key === 'Enter') this._setTarget();
    });
  }

  setGameState(gameState) {
    this.gameState = gameState;
    if (this.gameState) {
      this.gameState.on('roundEnd', (data) => this._onRoundEnd(data));
      this.gameState.on('gameOver', (data) => this._onGameOver(data));
    }
  }

  _onRoundEnd(data) {
    const scores = data.scores;
    const details = scores.details || [];
    const cumulativeScores = scores.cumulativeScores || [];

    // Update player totals with animation
    for (let i = 0; i < 4; i++) {
      this._animateScoreUpdate(this.elements.playerTotals[i], cumulativeScores[i] || 0);
      this._animateScoreUpdate(this.elements.playerTotalDetails[i], cumulativeScores[i] || 0);
    }

    // Update lead indicator
    this._updateLeadIndicators(cumulativeScores);

    // Update player detail rows
    details.forEach(d => {
      this._animateScoreUpdate(this.elements.playerRoundScores[d.player], d.score);
      this._animateScoreUpdate(this.elements.playerCumulativeScores[d.player], cumulativeScores[d.player] || 0);
    });

    // Add to round history
    this._addRoundToHistory(scores);

    this.show();
  }

  _onGameOver(data) {
    this._onRoundEnd({ scores: { details: [], cumulativeScores: data.finalScores }});
    const playerNames = this.gameState.players || ['You', 'East', 'Opponent (Top)', 'West'];
    const winner = playerNames[data.winner];
    this._addRoundToHistory({ round: 'GAME OVER', winner, final: true });

    // Play win/lose sound
    if (data.winner === 0) soundManager.playGameWin();
    else soundManager.playGameLose();
  }

  _animateScoreUpdate(element, newValue) {
    if (!element) return;
    const oldValue = parseFloat(element.textContent) || 0;
    const newVal = parseFloat(newValue) || 0;

    if (oldValue === newVal) return;

    element.classList.add('score-pop');
    element.classList.toggle('score-positive', newVal > oldValue);
    element.classList.toggle('score-negative', newVal < oldValue);
    element.textContent = newVal.toFixed(1);

    setTimeout(() => {
      element.classList.remove('score-pop', 'score-positive', 'score-negative');
    }, 600);
  }

  _updateLeadIndicators(cumulativeScores) {
    const maxScore = Math.max(...cumulativeScores);
    const leaders = cumulativeScores.map((score, i) => score === maxScore ? i : -1).filter(i => i !== -1);

    // Clear all lead indicators
    for (let i = 0; i < 4; i++) {
      this.elements.playerLeads[i].textContent = '';
      this.elements.playerLeads[i].className = 'player-lead';
    }

    // Show lead for top players (if not tied)
    if (leaders.length === 1) {
      const leader = leaders[0];
      this.elements.playerLeads[leader].textContent = '[CROWN] Leading';
      this.elements.playerLeads[leader].className = 'player-lead leading';
    }
  }

  _addRoundToHistory(scores) {
    const roundNum = scores.round || this.gameState.roundNumber;
    const isFinal = scores.final === true;
    const div = document.createElement('div');
    div.className = `round-entry ${isFinal ? 'final-round' : ''}`;
    div.setAttribute('role', 'listitem');

    const playerScores = scores.playerScores || scores.teamScores || [0, 0, 0, 0];
    const cumScores = scores.cumulativeScores || [0, 0, 0, 0];

    div.innerHTML = `
      <span class="round-num">${isFinal ? '? Final' : `Round ${roundNum}`}</span>
      <span class="round-scores">
        <span class="player-0">${playerScores[0] > 0 ? '+' : ''}${playerScores[0].toFixed(1)}</span>
        <span class="player-1">${playerScores[1] > 0 ? '+' : ''}${playerScores[1].toFixed(1)}</span>
        <span class="player-2">${playerScores[2] > 0 ? '+' : ''}${playerScores[2].toFixed(1)}</span>
        <span class="player-3">${playerScores[3] > 0 ? '+' : ''}${playerScores[3].toFixed(1)}</span>
      </span>
      <span class="round-cumulative">${cumScores[0].toFixed(1)} | ${cumScores[1].toFixed(1)} | ${cumScores[2].toFixed(1)} | ${cumScores[3].toFixed(1)}</span>
    `;

    this.elements.roundsList.insertBefore(div, this.elements.roundsList.firstChild);

    // Limit history to last 20 rounds
    const entries = this.elements.roundsList.querySelectorAll('.round-entry');
    if (entries.length > 20) {
      entries[entries.length - 1].remove();
    }
  }

  _clearHistory() {
    if (confirm('Clear round history?')) {
      this.elements.roundsList.innerHTML = '';
    }
  }

  _setTarget() {
    const target = parseInt(this.elements.targetInput.value, 10);
    if (target >= 10 && target <= 200) {
      this.gameState.targetScore = target;
      this.gameState.scoring.setTargetScore(target);
      this.emit('targetChanged', target);
    }
  }

  show() { this.elements.root.style.display = 'block'; }
  hide() { this.elements.root.style.display = 'none'; }
  toggle() { this.elements.root.style.display === 'none' ? this.show() : this.hide(); }

  destroy() {
    // Clear all tracked timeouts
    this._timeouts.forEach(timer => clearTimeout(timer));
    this._timeouts.clear();

    // Remove all tracked event listeners
    this._eventListeners.forEach((handler, event) => {
      this.container.removeEventListener(event, handler);
    });
    this._eventListeners.clear();

    if (this.gameState) {
      this.gameState.removeAllListeners();
    }
    this.container.innerHTML = '';
  }
}

export default Scoreboard;