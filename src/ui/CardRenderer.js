/**
 * Card Renderer - Creates DOM elements for cards with animations
 * Uses Unicode suits ([S][H][D][C])
 */
import { Card, SUIT_SYMBOLS } from '../core/Card.js';
import { soundManager } from '../utils/SoundManager.js';
// Card is already imported, no need for dynamic require

export class CardRenderer {
  constructor(options = {}) {
    this.animationSpeed = options.animationSpeed || 1.0;
    this.cardWidth = 80;
    this.cardHeight = 112;
    this.cardBackClass = options.cardBack || 'default';
  }

  setAnimationSpeed(speed) { this.animationSpeed = speed; }

  /**
   * Create a card DOM element
   * @param {Card} card - Card object
   * @param {Object} options - { faceUp, selectable, draggable, data }
   * @returns {HTMLElement}
   */
  createCardElement(card, options = {}) {
    const { faceUp = true, selectable = false, draggable = false, data = {}, onClick, onDragStart } = options;

    const el = document.createElement('div');
    el.className = `card ${faceUp ? 'face-up' : 'face-down'} ${this.cardBackClass}`;
    el.style.width = `${this.cardWidth}px`;
    el.style.height = `${this.cardHeight}px`;
    el.dataset.cardId = card.id;
    Object.entries(data).forEach(([k, v]) => el.dataset[k] = v);

    if (faceUp) {
      const isRed = card.suit === 'H' || card.suit === 'D';
      el.classList.toggle('red', isRed);
      el.classList.toggle('black', !isRed);

      el.innerHTML = `
        <div class="card-corner top-left">
          <span class="rank">${card.getDisplayRank()}</span>
          <span class="suit">${SUIT_SYMBOLS[card.suit]}</span>
        </div>
        <div class="card-center">
          <span class="suit-large">${SUIT_SYMBOLS[card.suit]}</span>
        </div>
        <div class="card-corner bottom-right">
          <span class="rank">${card.getDisplayRank()}</span>
          <span class="suit">${SUIT_SYMBOLS[card.suit]}</span>
        </div>
      `;
    } else {
      el.innerHTML = '<div class="card-back-pattern"></div>';
    }

    if (selectable) {
      el.classList.add('selectable');
      if (onClick) {
        el.addEventListener('click', () => onClick(el, card));
      } else {
        el.addEventListener('click', () => this._onCardClick(el));
      }
      if (onDragStart) {
        el.addEventListener('mousedown', (e) => onDragStart(e, el, card));
      } else {
        el.addEventListener('mousedown', (e) => this._onDragStart(e, el));
      }
    }

    if (draggable) {
      el.draggable = true;
      if (onDragStart) {
        el.addEventListener('dragstart', (e) => onDragStart(e, el, card));
      } else {
        el.addEventListener('dragstart', (e) => this._onDragStart(e, el));
      }
      el.addEventListener('dragend', (e) => this._onDragEnd(e, el));
    }

    return el;
  }

  _onCardClick(el) {
    if (el.classList.contains('selected')) {
      el.classList.remove('selected');
    } else {
      // Deselect siblings
      document.querySelectorAll('.card.selected').forEach(c => c.classList.remove('selected'));
      el.classList.add('selected');
    }
    soundManager.playClick();
  }

  _onDragStart(e, el) {
    el.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', el.dataset.cardId);
  }

  _onDragEnd(e, el) {
    el.classList.remove('dragging');
  }

  /**
   * Create a card placeholder (empty slot)
   */
  createPlaceholder() {
    const el = document.createElement('div');
    el.className = 'card placeholder';
    el.style.width = `${this.cardWidth}px`;
    el.style.height = `${this.cardHeight}px`;
    return el;
  }

  /**
   * Animate card from one position to another
   * @param {HTMLElement} cardEl - Card element
   * @param {Object} from - {x, y, rotation, scale}
   * @param {Object} to - {x, y, rotation, scale}
   * @param {Function} onComplete - Callback
   */
  animateCard(cardEl, from, to, onComplete) {
    const duration = 300 / this.animationSpeed;

    // Set initial position
    cardEl.style.transition = 'none';
    cardEl.style.transform = `translate(${from.x}px, ${from.y}px) rotate(${from.rotation || 0}deg) scale(${from.scale || 1})`;
    cardEl.style.zIndex = 1000;

    // Force reflow
    cardEl.offsetHeight;

    // Animate
    cardEl.style.transition = `transform ${duration}ms cubic-bezier(0.4, 0, 0.2, 1)`;
    cardEl.style.transform = `translate(${to.x}px, ${to.y}px) rotate(${to.rotation || 0}deg) scale(${to.scale || 1})`;

    setTimeout(() => {
      cardEl.style.transition = '';
      cardEl.style.zIndex = '';
      if (onComplete) onComplete();
    }, duration);
  }

  /**
   * Animate card to center (trick play)
   */
  animateToCenter(cardEl, playerPosition, onComplete) {
    const centerX = window.innerWidth / 2 - this.cardWidth / 2;
    const centerY = window.innerHeight / 2 - this.cardHeight / 2;

    // Calculate offset based on player position
    const offsets = {
      0: { x: centerX, y: centerY + 150 },  // Bottom
      1: { x: centerX - 150, y: centerY },  // Right
      2: { x: centerX, y: centerY - 150 },  // Top
      3: { x: centerX + 150, y: centerY }   // Left
    };

    const start = offsets[playerPosition] || { x: centerX, y: centerY };
    const end = { x: centerX, y: centerY, scale: 1.2 };

    this.animateCard(cardEl, { x: 0, y: 0, scale: 1 }, end, onComplete);
  }

  /**
   * Animate trick collection to winner
   */
  animateTrickCollection(trickCards, winnerPosition, onComplete) {
    const winnerOffsets = {
      0: { x: window.innerWidth / 2, y: window.innerHeight - 200 },  // Bottom
      1: { x: window.innerWidth - 200, y: window.innerHeight / 2 },  // Right
      2: { x: window.innerWidth / 2, y: 200 },                       // Top
      3: { x: 200, y: window.innerHeight / 2 }                       // Left
    };

    const target = winnerOffsets[winnerPosition] || { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    let completed = 0;
    trickCards.forEach((cardEl, i) => {
      setTimeout(() => {
        this.animateCard(cardEl, { x: 0, y: 0, scale: 1.2 },
          { x: target.x - window.innerWidth/2 + this.cardWidth/2, y: target.y - window.innerHeight/2 + this.cardHeight/2, scale: 0.5 },
          () => {
            cardEl.style.display = 'none';
            completed++;
            if (completed === trickCards.length && onComplete) onComplete();
          });
      }, i * 100 / this.animationSpeed);
    });
  }

  /**
   * Deal animation for multiple cards
   */
  animateDeal(cardElements, playerPositions, onComplete) {
    const dealPositions = {
      0: { x: window.innerWidth / 2 - this.cardWidth / 2, y: window.innerHeight - 180 },
      1: { x: window.innerWidth - 150, y: window.innerHeight / 2 - this.cardHeight / 2 },
      2: { x: window.innerWidth / 2 - this.cardWidth / 2, y: 100 },
      3: { x: 70, y: window.innerHeight / 2 - this.cardHeight / 2 }
    };

    let completed = 0;
    const total = cardElements.length;

    cardElements.forEach((cardEl, i) => {
      const playerPos = playerPositions[i] || 0;
      const target = dealPositions[playerPos];

      // Start from deck position (center)
      cardEl.style.position = 'fixed';
      cardEl.style.left = `${window.innerWidth / 2 - this.cardWidth / 2}px`;
      cardEl.style.top = `${window.innerHeight / 2 - this.cardHeight / 2}px`;
      cardEl.style.zIndex = 100 + i;
      cardEl.style.transform = 'rotate(-90deg) scale(0.5)';
      cardEl.style.opacity = '0';
      document.body.appendChild(cardEl);

      setTimeout(() => {
        cardEl.style.transition = `all ${400/this.animationSpeed}ms cubic-bezier(0.4, 0, 0.2, 1)`;
        cardEl.style.transform = `translate(${target.x - window.innerWidth/2}px, ${target.y - window.innerHeight/2}px) rotate(0deg) scale(1)`;
        cardEl.style.opacity = '1';

        setTimeout(() => {
          cardEl.style.transition = '';
          cardEl.style.position = '';
          cardEl.style.left = '';
          cardEl.style.top = '';
          cardEl.style.zIndex = '';
          completed++;
          if (completed === total && onComplete) onComplete();
        }, 400 / this.animationSpeed);
      }, i * 50 / this.animationSpeed);
    });
  }
}

export default CardRenderer;