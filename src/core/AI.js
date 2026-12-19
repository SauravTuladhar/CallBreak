/**
 * AI Players for Callbreak
 * Three difficulty levels: Easy, Medium, Hard
 */
import { Card, TRUMP_SUIT } from './Card.js';
import { getValidPlays, evaluateTrick } from './Rules.js';

/**
 * Base AI Strategy Interface
 */
export class AIStrategy {
  constructor(difficulty) { this.difficulty = difficulty; }

  makeBid(hand, gameState) { throw new Error('Not implemented'); }
  playCard(hand, validPlays, gameState) { throw new Error('Not implemented'); }

  // Helper: count tricks likely to win
  estimateTricks(hand, gameState) {
    try {
      let tricks = 0;
      const trumpCount = hand.filter(c => c.isTrump()).length;
      const highTrumps = hand.filter(c => c.isTrump() && c.rank >= 11).length; // J,Q,K,A
      const highNonTrumps = hand.filter(c => !c.isTrump() && c.rank >= 13).length; // K,A

      // Each high trump is roughly a trick
      tricks += highTrumps * 0.8;
      // High non-trumps depend on distribution
      tricks += highNonTrumps * 0.5;
      // Long trump suit
      if (trumpCount >= 5) tricks += 0.5;
      if (trumpCount >= 7) tricks += 1;

      return Math.min(13, Math.round(tricks));
    } catch (e) {
      console.error('estimateTricks error:', e.message);
      return 0;
    }
  }

  // Helper: card strength in context
  cardStrength(card, gameState, isLeading) {
    try {
      let strength = card.rank / 14; // 0-1 base
      if (card.isTrump()) strength += 1; // Trump bonus

      // Adjust based on cards played
      const played = gameState.playedCards || [];
      const higherTrumpsPlayed = played.filter(p => p.card.isTrump() && p.card.rank > card.rank).length;
      strength -= higherTrumpsPlayed * 0.15;

      return strength;
    } catch (e) {
      console.error('cardStrength error:', e.message);
      return card.rank / 14;
    }
  }
}

/**
 * Easy AI: Random valid moves, simple bidding
 */
export class EasyAI extends AIStrategy {
  constructor() { super('easy'); }

  makeBid(hand, gameState) {
    // Random bid 0-5, biased toward 1-3
    const bids = [0, 1, 1, 2, 2, 2, 3, 3, 4, 5];
    return bids[Math.floor(Math.random() * bids.length)];
  }

  playCard(hand, validPlays, gameState) {
    try {
      // Play random valid card
      return validPlays[Math.floor(Math.random() * validPlays.length)];
    } catch (e) {
      console.error('EasyAI.playCard error:', e.message);
      return validPlays?.[0];
    }
  }
}

/**
 * Medium AI: Heuristic-based
 * - Counts high cards, tracks played cards
 * - Basic bidding based on hand evaluation
 * - Plays high cards when leading, follows suit intelligently
 */
export class MediumAI extends AIStrategy {
  constructor() { super('medium'); }

  makeBid(hand, gameState) {
    const estimate = this.estimateTricks(hand, gameState);
    // Add some variance
    const variance = Math.floor(Math.random() * 3) - 1; // -1, 0, 1
    let bid = Math.max(0, Math.min(13, estimate + variance));

    // Check total bid constraint (cannot equal 13 if last bidder)
    // Handle both array and BiddingManager object
    let bids = [];
    if (Array.isArray(gameState.bidding)) {
      bids = gameState.bidding;
    } else if (gameState.bidding && typeof gameState.bidding.getBids === 'function') {
      bids = gameState.bidding.getBids();
    }

    const otherBids = bids.filter((b, i) => b !== undefined && i !== gameState.currentPlayer);
    const bidsSoFar = otherBids.length;
    if (bidsSoFar === 3) {
      const sumOtherBids = otherBids.reduce((a, b) => a + b, 0);
      if (bid === 13 - sumOtherBids) {
        bid = Math.max(0, bid - 1);
      }
    }

    return bid;
  }

  playCard(hand, validPlays, gameState) {
    try {
      const ledSuit = gameState.currentTrick?.length > 0 ? gameState.currentTrick[0].suit : null;
      const isLeading = gameState.currentTrick?.length === 0;
      const trickNumber = gameState.trickHistory?.length || 0;

      // If leading: play strongest card
      if (isLeading) {
        return this._chooseLead(validPlays, hand, gameState);
      }

      // Following suit
      const sameSuit = validPlays.filter(c => c.suit === ledSuit);
      if (sameSuit.length > 0) {
        return this._chooseFollow(sameSuit, gameState, hand);
      }

      // Can't follow suit: discard or trump
      return this._chooseDiscard(validPlays, hand, gameState);
    } catch (e) {
      console.error('MediumAI.playCard error:', e.message);
      // Fallback: play first valid card
      return validPlays?.[0];
    }
  }

  _chooseLead(validPlays, hand, gameState) {
    try {
      // Prefer: high trump, then high non-trump of longest suit
      const trumps = validPlays.filter(c => c.isTrump());
      if (trumps.length > 0) {
        // Play highest trump unless we have many
        if (hand.filter(c => c.isTrump()).length > 4 && trumps.some(c => c.rank >= 12)) {
          // Save high trumps, play medium
          const medium = trumps.filter(c => c.rank >= 9 && c.rank <= 11);
          if (medium.length > 0) return medium[Math.floor(Math.random() * medium.length)];
        }
        return trumps.reduce((a, b) => a.rank > b.rank ? a : b);
      }

      // No trumps: find longest suit and play high card
      const suits = ['H', 'D', 'C'];
      let bestSuit = suits[0], bestLen = 0;
      for (const suit of suits) {
        const len = hand.filter(c => c.suit === suit).length;
        if (len > bestLen) { bestLen = len; bestSuit = suit; }
      }
      const suitCards = validPlays.filter(c => c.suit === bestSuit);
      if (suitCards.length > 0) return suitCards.reduce((a, b) => a.rank > b.rank ? a : b);

      // Fallback: highest card
      return validPlays.reduce((a, b) => a.rank > b.rank ? a : b);
    } catch (e) {
      console.error('MediumAI._chooseLead error:', e.message);
      return validPlays?.[0];
    }
  }

  _chooseFollow(sameSuit, gameState, hand) {
    try {
      const trick = gameState.currentTrick || [];
      const winningCard = trick.length > 0 ? trick.reduce((a, b) =>
        b.compare(a, trick[0].suit) > 0 ? b : a) : null;

      if (!winningCard) return sameSuit?.[0] ?? null;

      // Can we beat it?
      const winners = sameSuit.filter(c => c.compare(winningCard, winningCard.suit) > 0);
      if (winners.length > 0) {
        // Play lowest winner
        return winners.reduce((a, b) => a.rank < b.rank ? a : b);
      }

      // Can't win: play lowest
      return sameSuit.reduce((a, b) => a.rank < b.rank ? a : b);
    } catch (e) {
      console.error('MediumAI._chooseFollow error:', e.message);
      return sameSuit?.[0] ?? null;
    }
  }

  _chooseDiscard(validPlays, hand, gameState) {
    try {
      const trumps = validPlays.filter(c => c.isTrump());
      const nonTrumps = validPlays.filter(c => !c.isTrump());

      // If another player is winning, don't waste trump
      const trick = gameState.currentTrick || [];
      const leader = gameState.trickLeader || 0;
      let opponentWinning = false;
      if (trick.length >= 2) {
        const winnerIdx = trick.reduce((best, card, i) =>
          card.compare(trick[best], trick[0].suit) > 0 ? i : best, 0);
        const winnerPlayer = (leader + winnerIdx) % 4;
        opponentWinning = winnerPlayer !== gameState.currentPlayer;
      }

      if (opponentWinning && trumps.length > 0 && nonTrumps.length > 0) {
        return nonTrumps.reduce((a, b) => a.rank < b.rank ? a : b);
      }

      // Late game: save trumps
      const tricksPlayed = gameState.trickHistory?.length || 0;
      if (tricksPlayed > 9 && trumps.length > 0 && nonTrumps.length > 0) {
        return nonTrumps.reduce((a, b) => a.rank < b.rank ? a : b);
      }

      // Discard lowest non-trump
      if (nonTrumps.length > 0) {
        return nonTrumps.reduce((a, b) => a.rank < b.rank ? a : b);
      }

      // Must play trump: play lowest
      return trumps.reduce((a, b) => a.rank < b.rank ? a : b);
    } catch (e) {
      console.error('MediumAI._chooseDiscard error:', e.message);
      // Fallback: lowest valid play
      return validPlays?.[0];
    }
  }
}

/**
 * Hard AI: Advanced heuristics
 * - Card counting (tracks all played cards)
 * - Opponent modeling (infers distribution)
 * - Endgame reasoning
 */
export class HardAI extends AIStrategy {
  constructor() { super('hard'); }

  makeBid(hand, gameState) {
    // More accurate estimation
    let tricks = 0;
    const playedCards = gameState.playedCards?.map(p => p.card) || [];

    // Sure tricks: A,K of non-trump (if not many cards in suit)
    for (const suit of ['H', 'D', 'C']) {
      const suitCards = hand.filter(c => c.suit === suit).sort((a, b) => b.rank - a.rank);
      const higherPlayed = playedCards.filter(c => c.suit === suit && c.rank > (suitCards[0]?.rank || 0)).length;
      if (suitCards.length > 0) {
        if (suitCards[0].rank === 14) { // Ace
          if (suitCards.length === 1 || higherPlayed === 0) tricks += 0.95;
          else tricks += 0.7;
        }
        if (suitCards[0].rank === 13 && (suitCards.length === 1 || higherPlayed <= 1)) tricks += 0.6;
      }
    }

    // Trump tricks
    const trumps = hand.filter(c => c.isTrump()).sort((a, b) => b.rank - a.rank);
    const trumpPlayed = playedCards.filter(c => c.isTrump()).length;
    const trumpRemaining = 13 - trumpPlayed;
    for (let i = 0; i < trumps.length; i++) {
      const higherTrumpsOut = trumpRemaining - trumps.length + i;
      if (higherTrumpsOut <= 1) tricks += 0.9;
      else if (higherTrumpsOut <= 3) tricks += 0.6;
      else if (higherTrumpsOut <= 5) tricks += 0.3;
    }

    // Length tricks
    for (const suit of ['H', 'D', 'C']) {
      const len = hand.filter(c => c.suit === suit).length;
      if (len >= 5) tricks += 0.3;
      if (len >= 6) tricks += 0.3;
    }

    let bid = Math.round(tricks);

    // Adjust for total bid constraint (cannot equal 13 if last bidder)
    // Handle both array and BiddingManager object
    let bids = [];
    if (Array.isArray(gameState.bidding)) {
      bids = gameState.bidding;
    } else if (gameState.bidding && typeof gameState.bidding.getBids === 'function') {
      bids = gameState.bidding.getBids();
    }

    const otherBids = bids.filter((b, i) => b !== undefined && i !== gameState.currentPlayer);
    const bidsSoFar = otherBids.length;
    if (bidsSoFar === 3) {
      const sumOtherBids = otherBids.reduce((a, b) => a + b, 0);
      if (bid === 13 - sumOtherBids) {
        bid = Math.max(0, bid - 1);
      }
    }

    return Math.max(0, Math.min(13, bid));
  }

  playCard(hand, validPlays, gameState) {
    try {
      const ledSuit = gameState.currentTrick?.length > 0 ? gameState.currentTrick[0].suit : null;
      const isLeading = gameState.currentTrick?.length === 0;
      const trickNumber = gameState.trickHistory?.length || 0;

      if (isLeading) return this._leadCard(validPlays, hand, gameState, trickNumber);

      const sameSuit = validPlays.filter(c => c.suit === ledSuit);
      if (sameSuit.length > 0) return this._followSuit(sameSuit, hand, gameState, trickNumber);

      return this._discardOrTrump(validPlays, hand, gameState, trickNumber);
    } catch (e) {
      console.error('HardAI.playCard error:', e.message);
      // Fallback: play first valid card
      return validPlays?.[0];
    }
  }

  _leadCard(validPlays, hand, gameState, trickNumber) {
    try {
      // Endgame: cash winners
      if (trickNumber > 9) {
        const winners = this._findSureWinners(validPlays, hand, gameState);
        if (winners.length > 0) return winners[0];
      }

      // Trump management
      const trumps = validPlays.filter(c => c.isTrump());
      const myTrumps = hand.filter(c => c.isTrump());
      const trumpPlayed = gameState.playedCards?.filter(p => p.card.isTrump()).length || 0;
      const trumpOut = 13 - myTrumps.length - trumpPlayed;

      // If short trump, don't lead trump
      if (myTrumps.length <= 2 && trumps.length > 0 && validPlays.length > trumps.length) {
        // Lead side suit
      } else if (trumps.length > 0) {
        // Lead trump strategically
        if (myTrumps.length >= 5) {
          // Draw trumps: play high
          return trumps.reduce((a, b) => a.rank > b.rank ? a : b);
        } else if (trumpOut <= 2) {
          // Few trumps out: play high to draw
          return trumps.reduce((a, b) => a.rank > b.rank ? a : b);
        }
      }

      // Lead from longest/strongest side suit
      const suits = ['H', 'D', 'C'];
      let bestSuit = null, bestScore = -1;
      for (const suit of suits) {
        const suitCards = hand.filter(c => c.suit === suit);
        if (suitCards.length === 0) continue;
        let score = suitCards.length * 0.5;
        suitCards.forEach(c => {
          if (c.rank === 14) score += 2;
          else if (c.rank === 13) score += 1.5;
          else if (c.rank === 12) score += 1;
          else if (c.rank === 11) score += 0.5;
        });
        if (score > bestScore) { bestScore = score; bestSuit = suit; }
      }

      if (bestSuit) {
        const suitCards = validPlays.filter(c => c.suit === bestSuit);
        if (suitCards.length > 0) {
          // Lead high from sequence, low from broken
          const hasAK = suitCards.some(c => c.rank >= 13);
          if (hasAK) return suitCards.reduce((a, b) => a.rank > b.rank ? a : b);
          return suitCards.reduce((a, b) => a.rank < b.rank ? a : b); // Fourth best
        }
      }

      // Fallback
      return validPlays.reduce((a, b) => a.rank > b.rank ? a : b);
    } catch (e) {
      console.error('HardAI._leadCard error:', e.message);
      return validPlays?.[0];
    }
  }

  _followSuit(sameSuit, hand, gameState, trickNumber) {
    try {
      const trick = gameState.currentTrick || [];
      const winningCard = trick.reduce((a, b) =>
        b.compare(a, trick[0].suit) > 0 ? b : a);

      const winners = sameSuit.filter(c => c.compare(winningCard, winningCard.suit) > 0);

      // Opponent winning? (For signaling, we don't want to waste high cards if opponent is already winning)
      // In individual play, "opponent" is anyone not us - check if another player is winning
      const leader = gameState.trickLeader || 0;
      let opponentWinning = false;
      if (trick.length >= 2) {
        const winnerIdx = trick.reduce((best, card, i) =>
          card.compare(trick[best], trick[0].suit) > 0 ? i : best, 0);
        const winnerPlayer = (leader + winnerIdx) % 4;
        opponentWinning = winnerPlayer !== gameState.currentPlayer;
      }

      if (opponentWinning && winners.length > 0) {
        // Don't waste high cards if opponent is already winning
        // Just play lowest winner
        return winners.reduce((a, b) => a.rank < b.rank ? a : b);
      }

      if (winners.length > 0) {
        // Play lowest winner
        return winners.reduce((a, b) => a.rank < b.rank ? a : b);
      }

      // Can't win: signal or discard low
      if (sameSuit.length > 1) {
        // Play high-low to signal
        const sorted = sameSuit.sort((a, b) => a.rank - b.rank);
        // If we have high cards, play low then high
        return sorted[0];
      }
      return sameSuit.reduce((a, b) => a.rank < b.rank ? a : b);
    } catch (e) {
      console.error('HardAI._followSuit error:', e.message);
      return sameSuit?.[0] ?? null;
    }
  }

  _discardOrTrump(validPlays, hand, gameState, trickNumber) {
    try {
      const trumps = validPlays.filter(c => c.isTrump());
      const nonTrumps = validPlays.filter(c => !c.isTrump());

      // Endgame: save trumps for winners
      if (trickNumber > 10 && trumps.length > 0 && nonTrumps.length > 0) {
        const sureWinners = this._findSureWinners(nonTrumps, hand, gameState);
        if (sureWinners.length > 0) {
          return nonTrumps.reduce((a, b) => a.rank < b.rank ? a : b);
        }
      }

      // If another player is winning, don't waste trump
      const trick = gameState.currentTrick || [];
      const leader = gameState.trickLeader || 0;
      let opponentWinning = false;
      if (trick.length >= 2) {
        const winnerIdx = trick.reduce((best, card, i) =>
          card.compare(trick[best], trick[0].suit) > 0 ? i : best, 0);
        const winnerPlayer = (leader + winnerIdx) % 4;
        opponentWinning = winnerPlayer !== gameState.currentPlayer;
      }

      if (opponentWinning && trumps.length > 0 && nonTrumps.length > 0) {
        return nonTrumps.reduce((a, b) => a.rank < b.rank ? a : b);
      }

      // Late game: save high trumps
      if (trickNumber > 8 && trumps.length > 0) {
        const highTrumps = trumps.filter(c => c.rank >= 11);
        if (highTrumps.length > 0 && nonTrumps.length > 0) {
          return nonTrumps.reduce((a, b) => a.rank < b.rank ? a : b);
        }
      }

      // Discard lowest non-trump
      if (nonTrumps.length > 0) {
        return nonTrumps.reduce((a, b) => a.rank < b.rank ? a : b);
      }

      // Must trump: play lowest
      return trumps.reduce((a, b) => a.rank < b.rank ? a : b);
    } catch (e) {
      console.error('HardAI._discardOrTrump error:', e.message);
      return validPlays?.[0];
    }
  }

  _findSureWinners(cards, hand, gameState) {
    const played = gameState.playedCards?.map(p => p.card) || [];
    return cards.filter(card => {
      if (card.isTrump()) {
        const higherOut = played.filter(c => c.isTrump() && c.rank > card.rank).length;
        const totalHigher = 14 - card.rank;
        return higherOut >= totalHigher - 1; // At most one higher out
      } else {
        const higherOut = played.filter(c => c.suit === card.suit && c.rank > card.rank).length;
        const totalHigher = 14 - card.rank;
        return higherOut >= totalHigher;
      }
    });
  }
}

// Factory
export function createAI(difficulty) {
  switch (difficulty) {
    case 'easy': return new EasyAI();
    case 'medium': return new MediumAI();
    case 'hard': return new HardAI();
    default: return new MediumAI();
  }
}

export class AIPlayer {
  constructor(difficulty = 'medium') {
    this.strategy = createAI(difficulty);
  }

  setDifficulty(difficulty) {
    this.strategy = createAI(difficulty);
  }

  makeBid(hand, gameState) {
    return this.strategy.makeBid(hand, gameState);
  }

  playCard(hand, validPlays, gameState) {
    return this.strategy.playCard(hand, validPlays, gameState);
  }
}

export default { AIPlayer, createAI, EasyAI, MediumAI, HardAI };