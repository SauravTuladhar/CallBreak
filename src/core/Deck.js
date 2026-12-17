/**
 * Deck management for Callbreak
 * Wraps Card utility functions with deck state
 */
import { createDeck, shuffleDeck, dealCards, Card } from './Card.js';

export class Deck {
  constructor(cards = null) {
    this.cards = cards || createDeck();
  }

  static new() {
    return new Deck(createDeck());
  }

  static newShuffled() {
    return new Deck(shuffleDeck(createDeck()));
  }

  shuffle() {
    this.cards = shuffleDeck(this.cards);
    return this;
  }

  deal(players = 4, cardsPerPlayer = 13) {
    return dealCards(this.cards, players, cardsPerPlayer);
  }

  draw(count = 1) {
    const drawn = this.cards.splice(0, count);
    return drawn;
  }

  drawRandom(count = 1) {
    const drawn = [];
    for (let i = 0; i < count && this.cards.length > 0; i++) {
      const idx = Math.floor(Math.random() * this.cards.length);
      drawn.push(this.cards.splice(idx, 1)[0]);
    }
    return drawn;
  }

  remove(card) {
    const idx = this.cards.findIndex(c => c.equals(card));
    if (idx >= 0) this.cards.splice(idx, 1);
    return this;
  }

  has(card) {
    return this.cards.some(c => c.equals(card));
  }

  get length() { return this.cards.length; }

  clone() { return new Deck(this.cards.map(c => new Card(c.suit, c.rank))); }

  toJSON() { return this.cards.map(c => c.id); }

  static fromJSON(ids) {
    return new Deck(ids.map(id => Card.fromId(id)));
  }
}

export default Deck;