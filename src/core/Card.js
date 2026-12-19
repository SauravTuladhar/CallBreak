/**
 * Card representation for Callbreak
 * Suit: S=Spades, H=Hearts, D=Diamonds, C=Clubs
 * Rank: 2-14 (11=Jack, 12=Queen, 13=King, 14=Ace)
 * Spades is permanent trump
 */

export const SUITS = ['S', 'H', 'D', 'C'];
export const SUIT_SYMBOLS = { S: '[S]', H: '[H]', D: '[D]', C: '[C]' };
export const SUIT_NAMES = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
export const RANK_NAMES = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const TRUMP_SUIT = 'S';

export class Card {
  constructor(suit, rank) {
    if (!SUITS.includes(suit)) throw new Error(`Invalid suit: ${suit}`);
    if (rank < 2 || rank > 14) throw new Error(`Invalid rank: ${rank}`);
    this.suit = suit;
    this.rank = rank;
    this.id = (SUITS.indexOf(suit) * 13) + (rank - 2); // 0-51
  }

  static fromId(id) {
    if (id < 0 || id > 51) throw new Error(`Invalid card ID: ${id}`);
    const suitIndex = Math.floor(id / 13);
    const rank = (id % 13) + 2;
    return new Card(SUITS[suitIndex], rank);
  }

  static fromString(str) {
    // "AS", "10H", "KD", etc.
    const suit = str.slice(-1).toUpperCase();
    const rankStr = str.slice(0, -1).toUpperCase();
    let rank;
    if (rankStr === 'A') rank = 14;
    else if (rankStr === 'K') rank = 13;
    else if (rankStr === 'Q') rank = 12;
    else if (rankStr === 'J') rank = 11;
    else rank = parseInt(rankStr, 10);
    return new Card(suit, rank);
  }

  isTrump() { return this.suit === TRUMP_SUIT; }

  getSymbol() { return SUIT_SYMBOLS[this.suit]; }

  getDisplayRank() { return RANK_NAMES[this.rank] || this.rank; }

  toString() { return `${this.getDisplayRank()}${this.getSymbol()}`; }

  toShortString() { return `${this.getDisplayRank()}${this.suit}`; }

  equals(other) {
    return other instanceof Card && this.suit === other.suit && this.rank === other.rank;
  }

  // Compare two cards in context of a trick
  // ledSuit: suit of first card played in trick
  // Returns: 1 if this wins, -1 if other wins, 0 if equal (shouldn't happen)
  compare(other, ledSuit) {
    const thisTrump = this.isTrump();
    const otherTrump = other.isTrump();

    // Trump beats non-trump
    if (thisTrump && !otherTrump) return 1;
    if (!thisTrump && otherTrump) return -1;

    // Both trump or both non-trump: compare ranks
    // If same suit (or both non-trump non-led), higher rank wins
    if (this.suit === other.suit) {
      return this.rank - other.rank;
    }

    // Different suits, neither is trump: led suit wins
    if (this.suit === ledSuit && other.suit !== ledSuit) return 1;
    if (other.suit === ledSuit && this.suit !== ledSuit) return -1;

    // Different non-trump, non-led suits: shouldn't happen in valid play
    return 0;
  }

  // Sort: trump first (high to low), then by suit order, then rank high to low
  static sortCards(cards) {
    return [...cards].sort((a, b) => {
      const aTrump = a.isTrump();
      const bTrump = b.isTrump();
      if (aTrump && !bTrump) return -1;
      if (!aTrump && bTrump) return 1;
      if (aTrump && bTrump) return b.rank - a.rank;
      // Both non-trump: suit order (S,H,D,C but S already handled), then rank
      const suitOrder = { S: 0, H: 1, D: 2, C: 3 };
      if (suitOrder[a.suit] !== suitOrder[b.suit]) {
        return suitOrder[a.suit] - suitOrder[b.suit];
      }
      return b.rank - a.rank;
    });
  }
}

export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push(new Card(suit, rank));
    }
  }
  return deck;
}

export function shuffleDeck(deck) {
  const arr = [...deck];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function dealCards(deck, players = 4, cardsPerPlayer = 13) {
  if (deck.length < players * cardsPerPlayer) throw new Error('Not enough cards');
  const hands = Array.from({ length: players }, () => []);
  for (let i = 0; i < cardsPerPlayer; i++) {
    for (let p = 0; p < players; p++) {
      hands[p].push(deck[i * players + p]);
    }
  }
  return hands.map(h => Card.sortCards(h));
}