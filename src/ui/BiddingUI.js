/**
 * Bidding Interface - Number input and quick bid buttons
 */
import { EventEmitter } from '../utils/EventEmitter.js';
import { soundManager } from '../utils/SoundManager.js';

export class BiddingUI extends EventEmitter {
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
      <div class="bidding-ui" style="display:none;" role="dialog" aria-labelledby="bidding-title" aria-modal="true">
        <div class="bidding-header">
          <h3 id="bidding-title">Place Your Bid</h3>
          <p class="bidding-hint">Predict how many tricks you'll win (0-13)</p>
        </div>

        <div class="bidding-input-group">
          <label for="bid-input" class="visually-hidden">Your bid (0-13)</label>
          <input type="number" id="bid-input" min="0" max="13" value="1" aria-describedby="valid-range" />
          <div class="bid-slider-container">
            <input type="range" id="bid-slider" min="0" max="13" value="1" aria-hidden="true">
          </div>
        </div>

        <div class="bidding-quick-buttons" id="bid-buttons" role="group" aria-label="Quick bid options"></div>

        <div class="bidding-info" id="valid-range" aria-live="polite"></div>

        <div class="bidding-actions">
          <button class="btn btn-primary btn-lg" id="btn-confirm-bid">
            <span class="btn-text">Confirm Bid</span>
            <span class="btn-loading" aria-hidden="true">R</span>
          </button>
          <button class="btn btn-secondary btn-lg" id="btn-cancel-bid">Cancel</button>
        </div>

        <div class="bidding-tips" id="bidding-tips" aria-live="polite"></div>
      </div>
    `;

    this.elements = {
      root: this.container.querySelector('.bidding-ui'),
      input: this.container.querySelector('#bid-input'),
      slider: this.container.querySelector('#bid-slider'),
      buttons: this.container.querySelector('#bid-buttons'),
      validRange: this.container.querySelector('#valid-range'),
      confirmBtn: this.container.querySelector('#btn-confirm-bid'),
      cancelBtn: this.container.querySelector('#btn-cancel-bid'),
      tips: this.container.querySelector('#bidding-tips')
    };
  }

  _bindEvents() {
    // Sync input and slider
    const syncInputSlider = () => {
      this.elements.slider.value = this.elements.input.value;
      this._updateButtons();
    };
    this.elements.input.addEventListener('input', syncInputSlider);
    this._eventListeners.set('input', syncInputSlider);

    const syncSliderInput = () => {
      this.elements.input.value = this.elements.slider.value;
      this._updateButtons();
    };
    this.elements.slider.addEventListener('input', syncSliderInput);
    this._eventListeners.set('input-slider', syncSliderInput);

    this.elements.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._confirmBid();
      if (e.key === 'Escape') this.hide();
    });

    this.elements.confirmBtn.addEventListener('click', () => this._confirmBid());
    this.elements.cancelBtn.addEventListener('click', () => this.hide());
  }

  setGameState(gameState) {
    this.gameState = gameState;
    if (this.gameState) {
      this.gameState.on('biddingStart', (data) => this._onBiddingStart(data));
      this.gameState.on('bidPlaced', (data) => this._onBidPlaced(data));
      this.gameState.on('turnChange', (data) => this._onTurnChange(data));
    }
  }

  _onBiddingStart(data) {
    if (data.currentBidder === 0 && this.gameState.isSinglePlayer) {
      this.show();
      this._updateButtons();
    } else {
      this.hide();
    }
  }

  _onBidPlaced(data) {
    this._updateButtons();
    if (data.player === 0) this.hide();
  }

  _onTurnChange(data) {
    if (this.gameState.phase === 'bidding' && data.player === 0 && this.gameState.isSinglePlayer) {
      this.show();
      this._updateButtons();
    } else {
      this.hide();
    }
  }

  show() {
    this.elements.root.style.display = 'block';
    // Trigger entrance animation
    requestAnimationFrame(() => {
      this.elements.root.classList.add('show');
      this.elements.input.focus();
      this._updateButtons();
    });
  }

  hide() {
    this.elements.root.classList.remove('show');
    setTimeout(() => {
      this.elements.root.style.display = 'none';
    }, 200);
  }

  _updateButtons() {
    const validBids = this.gameState.bidding.getValidBids();

    // Update valid range hint
    if (validBids.length > 0) {
      const min = Math.min(...validBids);
      const max = Math.max(...validBids);
      if (min === max) {
        this.elements.validRange.innerHTML = `<span class="valid-range">Only valid bid: <strong>${min}</strong></span>`;
      } else {
        this.elements.validRange.innerHTML = `<span class="valid-range">Valid bids: <strong>${min}-${max}</strong></span>`;
      }
    } else {
      this.elements.validRange.innerHTML = '<span class="valid-range error">No valid bids!</span>';
    }

    // Clamp input/slider
    const current = parseInt(this.elements.input.value, 10);
    if (!validBids.includes(current)) {
      this.elements.input.value = validBids[0] || 0;
      this.elements.slider.value = validBids[0] || 0;
    }

    this.elements.input.min = Math.min(...validBids);
    this.elements.input.max = Math.max(...validBids);
    this.elements.input.step = 1;
    this.elements.slider.min = Math.min(...validBids);
    this.elements.slider.max = Math.max(...validBids);
    this.elements.slider.step = 1;

    // Quick bid buttons with better UX
    this.elements.buttons.innerHTML = '';
    validBids.forEach(bid => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bid-btn ${bid === current ? 'active' : ''}`;
      btn.textContent = bid;
      btn.setAttribute('aria-pressed', bid === current);
      btn.addEventListener('click', () => {
        this.elements.input.value = bid;
        this.elements.slider.value = bid;
        this._updateButtons();
        soundManager.playClick();
      });
      this.elements.buttons.appendChild(btn);
    });

    // Show bidding tips based on hand
    this._showBiddingTips(validBids);

    // Disable confirm if not valid
    const isValid = validBids.includes(parseInt(this.elements.input.value));
    this.elements.confirmBtn.disabled = !isValid;
    this.elements.confirmBtn.classList.toggle('btn-disabled', !isValid);
  }

  _showBiddingTips(validBids) {
    if (!this.gameState) return;

    const hand = this.gameState.getCurrentPlayerHand();
    const spadesCount = hand.filter(c => c.suit === 'S').length;
    const highSpades = hand.filter(c => c.suit === 'S' && (c.rank === 'A' || c.rank === 'K' || c.rank === 'Q')).length;
    const hasHighCards = hand.filter(c => c.rank === 'A' || c.rank === 'K').length;

    let tips = [];

    if (spadesCount >= 4) {
      tips.push(`You have ${spadesCount} Spades - consider bidding ${Math.min(spadesCount + 1, 13)}`);
    } else if (spadesCount <= 1) {
      tips.push(`Only ${spadesCount} Spade${spadesCount !== 1 ? 's' : ''} - bid cautiously (0-2)`);
    }

    if (highSpades >= 2) {
      tips.push(`Strong trump holding (${highSpades} high Spades)`);
    }

    if (hasHighCards >= 3) {
      tips.push(`Good high cards (${hasHighCards} Aces/Kings)`);
    }

    // Show only first 2 tips
    this.elements.tips.innerHTML = tips.slice(0, 2).map(tip =>
      `<span class="bid-tip"><span class="tip-icon">[TIP]</span>${tip}</span>`
    ).join('');
  }

  _confirmBid() {
    const bid = parseInt(this.elements.input.value, 10);
    const result = this.gameState.bid(bid);
    if (result.success) {
      soundManager.playBid();
      this.hide();
    } else {
      soundManager.playError();
      this.elements.input.classList.add('shake');
      setTimeout(() => this.elements.input.classList.remove('shake'), 300);
    }
  }

  destroy() {
    // Clear all tracked timeouts
    this._timeouts.forEach(timer => clearTimeout(timer));
    this._timeouts.clear();

    // Remove all tracked event listeners
    this._eventListeners.forEach((handler, event) => {
      this.container.removeEventListener(event, handler);
    });
    this._eventListeners.clear();

    this.gameState.off('biddingStart', this._onBiddingStart);
    this.gameState.off('bidPlaced', this._onBidPlaced);
    this.gameState.off('turnChange', this._onTurnChange);
    this.container.innerHTML = '';
  }
}

export default BiddingUI;
