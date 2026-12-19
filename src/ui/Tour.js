/**
 * Animated Onboarding Tour for Callbreak
 * Guides new users through the game flow with interactive highlights
 */

export class Tour {
  constructor(app) {
    this.app = app;
    this.currentStep = 0;
    this.overlay = null;
    this.contentEl = null;
    this.spotlight = null;
    this.isActive = false;
    this.steps = [
      {
        id: 'welcome',
        title: 'Welcome to Callbreak!',
        message: 'Callbreak is a trick-taking card game for 4 players. You\'ll play against 3 AI opponents.',
        target: null, // No specific target - full screen
        position: 'center',
      },
      {
        id: 'your-hand',
        title: 'Your Cards',
        message: 'Your hand is at the bottom. Drag cards to rearrange them - just like holding real cards!',
        target: '.hand-bottom',
        position: 'top',
      },
      {
        id: 'bidding',
        title: 'Place Your Bid',
        message: 'When bidding starts, predict how many tricks you\'ll win (0-13). Use the quick bid buttons or slider.',
        target: '#bidding-ui-container',
        position: 'top',
      },
      {
        id: 'playing',
        title: 'Play Cards',
        message: 'When it\'s your turn, click a highlighted card to play it. You must follow suit if possible!',
        target: '.hand-bottom',
        position: 'top',
      },
      {
        id: 'target-score',
        title: 'Target Score',
        message: 'First player to reach 51 points wins. You can change this in Settings.',
        target: '#game-screen header .game-title',
        position: 'bottom',
      },
      {
        id: 'ready',
        title: 'You\'re Ready!',
        message: 'Tap "Local Game" to start your first match. Good luck!',
        target: '#btn-local-game',
        position: 'center',
      },
    ];
  }

  /**
   * Check if tour should be shown
   */
  shouldShow() {
    return !localStorage.getItem('callbreak_tour_completed');
  }

  /**
   * Start the tour
   */
  start() {
    if (this.isActive) return;
    this.currentStep = 0;
    this.isActive = true;
    this._createOverlay();
    this._showStep(0);
  }

  /**
   * Skip the tour entirely
   */
  skip() {
    this._complete();
  }

  /**
   * Go to next step
   */
  next() {
    if (this.currentStep < this.steps.length - 1) {
      this.currentStep++;
      this._showStep(this.currentStep);
    } else {
      this._complete();
    }
  }

  /**
   * Go to previous step
   */
  prev() {
    if (this.currentStep > 0) {
      this.currentStep--;
      this._showStep(this.currentStep);
    }
  }

  /**
   * Create the tour overlay and elements
   */
  _createOverlay() {
    // Main overlay
    this.overlay = document.createElement('div');
    this.overlay.id = 'tour-overlay';
    this.overlay.className = 'tour-overlay';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-labelledby', 'tour-title');

    // Spotlight ring (highlight target element)
    this.spotlight = document.createElement('div');
    this.spotlight.className = 'tour-spotlight';
    this.overlay.appendChild(this.spotlight);

    // Content panel
    this.contentEl = document.createElement('div');
    this.contentEl.className = 'tour-content';
    this.contentEl.innerHTML = `
      <div class="tour-header">
        <h3 id="tour-title" class="tour-title"></h3>
        <button class="tour-close" aria-label="Skip tour">✕</button>
      </div>
      <div class="tour-body">
        <p class="tour-message"></p>
        <div class="tour-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${this.steps.length}" aria-valuenow="1">
          <div class="tour-progress-bar"></div>
        </div>
        <div class="tour-step-indicator" aria-live="polite">
          <span class="tour-current-step">1</span> / ${this.steps.length}
        </div>
      </div>
      <div class="tour-footer">
        <button class="btn btn-secondary tour-btn-prev" disabled>Previous</button>
        <button class="btn btn-primary tour-btn-next">Next</button>
        <button class="btn btn-ghost tour-btn-skip">Skip Tour</button>
      </div>
    `;

    this.overlay.appendChild(this.contentEl);
    document.body.appendChild(this.overlay);

    // Bind events
    this.contentEl.querySelector('.tour-btn-next').addEventListener('click', () => this.next());
    this.contentEl.querySelector('.tour-btn-prev').addEventListener('click', () => this.prev());
    this.contentEl.querySelector('.tour-btn-skip').addEventListener('click', () => this.skip());
    this.contentEl.querySelector('.tour-close').addEventListener('click', () => this.skip());

    // Keyboard navigation
    this._keydownHandler = (e) => {
      if (!this.isActive) return;
      if (e.key === 'Escape') this.skip();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') this.next();
      else if (e.key === 'ArrowLeft') this.prev();
    };
    document.addEventListener('keydown', this._keydownHandler);

    // Trigger entrance animation
    requestAnimationFrame(() => {
      this.overlay.classList.add('active');
    });
  }

  /**
   * Show a specific step
   */
  _showStep(index) {
    const step = this.steps[index];
    const titleEl = this.contentEl.querySelector('.tour-title');
    const messageEl = this.contentEl.querySelector('.tour-message');
    const progressBar = this.contentEl.querySelector('.tour-progress-bar');
    const stepIndicator = this.contentEl.querySelector('.tour-current-step');
    const prevBtn = this.contentEl.querySelector('.tour-btn-prev');
    const nextBtn = this.contentEl.querySelector('.tour-btn-next');

    // Update content
    titleEl.textContent = step.title;
    messageEl.textContent = step.message;
    stepIndicator.textContent = index + 1;
    progressBar.style.width = `${((index + 1) / this.steps.length) * 100}%`;

    // Update button states
    prevBtn.disabled = index === 0;
    if (index === this.steps.length - 1) {
      nextBtn.textContent = 'Get Started';
    } else {
      nextBtn.textContent = 'Next';
    }

    // Position spotlight and content
    this._positionForStep(step);
  }

  /**
   * Position spotlight and content for a step
   */
  _positionForStep(step) {
    // Reset spotlight
    this.spotlight.style.cssText = '';
    this.spotlight.classList.remove('visible');

    if (step.target) {
      const targetEl = document.querySelector(step.target);
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const padding = 12;

        this.spotlight.style.cssText = `
          left: ${rect.left - padding}px;
          top: ${rect.top - padding}px;
          width: ${rect.width + padding * 2}px;
          height: ${rect.height + padding * 2}px;
          border-radius: ${step.position === 'center' ? '50%' : '12px'};
        `;
        this.spotlight.classList.add('visible');
      }
    }

    // Position content panel relative to viewport
    const contentRect = this.contentEl.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Position content panel - default to bottom center
    this.contentEl.style.cssText = `
      position: fixed;
      left: 50%;
      bottom: 24px;
      transform: translateX(-50%);
      max-width: calc(100vw - 48px);
      width: 360px;
    `;

    // Adjust position based on target
    if (step.target) {
      const targetEl = document.querySelector(step.target);
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();

        if (step.position === 'top' && rect.top > contentRect.height + 40) {
          // Place above target
          this.contentEl.style.cssText = `
            position: fixed;
            left: ${Math.max(24, Math.min(rect.left, viewportWidth - 384))}px;
            bottom: auto;
            top: ${rect.top - contentRect.height - 24}px;
            transform: none;
            max-width: calc(100vw - 48px);
            width: 360px;
          `;
        } else if (step.position === 'bottom' && rect.bottom + contentRect.height + 40 < viewportHeight) {
          // Place below target
          this.contentEl.style.cssText = `
            position: fixed;
            left: ${Math.max(24, Math.min(rect.left, viewportWidth - 384))}px;
            bottom: auto;
            top: ${rect.bottom + 24}px;
            transform: none;
            max-width: calc(100vw - 48px);
            width: 360px;
          `;
        } else if (step.position === 'center') {
          // Center on screen
          this.contentEl.style.cssText = `
            position: fixed;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            max-width: calc(100vw - 48px);
            width: 360px;
          `;
        }
      }
    }

    // Ensure content stays within viewport on mobile
    this._clampContentToViewport();
  }

  _clampContentToViewport() {
    const rect = this.contentEl.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Horizontal clamp
    if (rect.left < 12) {
      this.contentEl.style.left = '12px';
      this.contentEl.style.transform = 'none';
    }
    if (rect.right > viewportWidth - 12) {
      this.contentEl.style.left = `${viewportWidth - rect.width - 12}px`;
      this.contentEl.style.transform = 'none';
    }

    // Vertical clamp
    if (rect.top < 12) {
      this.contentEl.style.top = '12px';
      this.contentEl.style.bottom = 'auto';
    }
    if (rect.bottom > viewportHeight - 12) {
      this.contentEl.style.bottom = '12px';
      this.contentEl.style.top = 'auto';
    }
  }

  /**
   * Complete the tour
   */
  _complete() {
    this.isActive = false;
    localStorage.setItem('callbreak_tour_completed', 'true');

    // Animate out
    this.overlay.classList.remove('active');
    setTimeout(() => {
      if (this.overlay && this.overlay.parentNode) {
        this.overlay.remove();
      }
      document.removeEventListener('keydown', this._keydownHandler);
    }, 300);
  }

  /**
   * Reset tour (for testing)
   */
  static reset() {
    localStorage.removeItem('callbreak_tour_completed');
  }

  /**
   * Clean up
   */
  destroy() {
    if (this.overlay && this.overlay.parentNode) {
      this.overlay.remove();
    }
    document.removeEventListener('keydown', this._keydownHandler);
    this.isActive = false;
  }
}

export default Tour;