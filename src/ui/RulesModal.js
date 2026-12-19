/**
 * Rules Modal - In-game rules reference
 */
import { EventEmitter } from '../utils/EventEmitter.js';

export class RulesModal extends EventEmitter {
  constructor(container) {
    super();
    this.container = container;
    this._createUI();
    this._bindEvents();
  }

  _createUI() {
    this.container.innerHTML = `
      <div class="rules-modal" style="display:none;">
        <div class="modal-overlay"></div>
        <div class="modal-content">
          <div class="modal-header">
            <h3>Callbreak Rules</h3>
            <button class="btn-icon" id="btn-close-rules" title="Close">x</button>
          </div>
          <div class="modal-body">
            <nav class="rules-tabs">
              <button class="tab-btn active" data-tab="overview">Overview</button>
              <button class="tab-btn" data-tab="bidding">Bidding</button>
              <button class="tab-btn" data-tab="play">Play</button>
              <button class="tab-btn" data-tab="scoring">Scoring</button>
            </nav>
            <div class="tab-panels">
              <div class="tab-panel active" id="tab-overview">
                <h4>Game Overview</h4>
                <ul>
                  <li><strong>Players:</strong> 4 individual players (no partnerships)</li>
                  <li><strong>Deck:</strong> Standard 52 cards, no jokers</li>
                  <li><strong>Trump:</strong> Spades ([S]) is always the permanent trump suit</li>
                  <li><strong>Deal:</strong> Each player receives 13 cards</li>
                  <li><strong>Objective:</strong> Win tricks to meet or exceed your bid</li>
                  <li><strong>Target:</strong> First player to reach 51 points wins (configurable)</li>
                </ul>
              </div>

              <div class="tab-panel" id="tab-bidding">
                <h4>Bidding</h4>
                <ul>
                  <li>After dealing, each player bids 0-13 tricks they expect to win</li>
                  <li>Bidding starts with player to dealer's left, proceeds clockwise</li>
                  <li><strong>Nil bid (0):</strong> Special bonus/penalty of ?10 points</li>
                  <li><strong>Constraint:</strong> Total of all four bids cannot equal 13</li>
                  <li>If the last bidder would make total 13, they must change their bid</li>
                </ul>
              </div>

              <div class="tab-panel" id="tab-play">
                <h4>Trick-Taking Play</h4>
                <ul>
                  <li>First trick led by player who bid first (left of dealer)</li>
                  <li>Players must <strong>follow suit</strong> if possible</li>
                  <li>If cannot follow suit, may play any card (including trump)</li>
                  <li>Highest card of led suit wins, unless a trump is played</li>
                  <li>If trumps played, highest trump wins</li>
                  <li>Winner of trick leads the next trick</li>
                  <li>13 tricks per round</li>
                </ul>
                <h4>Card Ranking</h4>
                <p><strong>Trump (Spades):</strong> A [S] K [S] Q [S] J [S] 10 [S] ... 2 [S]</p>
                <p><strong>Other suits:</strong> A [H] K [H] Q [H] J [H] ... 2 [H] (same for [D] [C])</p>
                <p>All spades outrank all non-spades</p>
              </div>

              <div class="tab-panel" id="tab-scoring">
                <h4>Scoring</h4>
                <ul>
                  <li><strong>Made bid:</strong> Score = bid + (overtricks x 0.1)</li>
                  <li>Example: Bid 4, win 5 tricks -> 4.1 points</li>
                  <li><strong>Failed bid:</strong> Score = ?bid</li>
                  <li>Example: Bid 4, win 3 tricks -> ?4 points</li>
                  <li><strong>Nil bid (0):</strong> Win 0 tricks -> +10; Win any tricks -> ?10</li>
                  <li><strong>Individual:</strong> Each player scores independently</li>
                  <li><strong>Game end:</strong> First player to reach target score wins</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.elements = {
      root: this.container.querySelector('.rules-modal'),
      overlay: this.container.querySelector('.modal-overlay'),
      tabs: this.container.querySelectorAll('.tab-btn'),
      panels: this.container.querySelectorAll('.tab-panel'),
      btnClose: this.container.querySelector('#btn-close-rules')
    };
  }

  _bindEvents() {
    this.elements.overlay.addEventListener('click', () => this.hide());
    this.elements.btnClose.addEventListener('click', () => this.hide());

    this.elements.tabs.forEach(tab => {
      tab.addEventListener('click', () => this._switchTab(tab.dataset.tab));
    });

    // ESC key to close
    this._escHandler = (e) => { if (e.key === 'Escape') this.hide(); };
    document.addEventListener('keydown', this._escHandler);
  }

  _switchTab(tabId) {
    this.elements.tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabId));
    this.elements.panels.forEach(p => p.classList.toggle('active', p.id === `tab-${tabId}`));
  }

  show() {
    this.elements.root.style.display = 'flex';
    this._switchTab('overview');
  }

  hide() {
    this.elements.root.style.display = 'none';
  }

  toggle() {
    this.elements.root.style.display === 'none' ? this.show() : this.hide();
  }

  destroy() {
    document.removeEventListener('keydown', this._escHandler);
    this.container.innerHTML = '';
  }
}

export default RulesModal;