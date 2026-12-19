/**
 * Game Rules Engine for Callbreak
 * Pure functions for trick evaluation, valid moves, scoring
 * No state - only logic
 */
import { Card, TRUMP_SUIT } from './Card.js';

/**
 * Determine valid cards a player can play
 * @param {Card[]} hand - Player's current hand
 * @param {Card[]} trick - Cards already played in current trick (in order)
 * @param {string} ledSuit - Suit of first card in trick (or null if first to play)
 * @returns {Card[]} Valid playable cards
 */
export function getValidPlays(hand, trick, ledSuit = null) {
  if (trick.length === 0) return [...hand]; // First to play: any card

  // Must follow suit if possible
  const sameSuit = hand.filter(c => c.suit === ledSuit);
  if (sameSuit.length > 0) return sameSuit;

  // Cannot follow suit: any card (including trump)
  return [...hand];
}

/**
 * Evaluate a completed trick and return winner index
 * @param {Card[]} trick - 4 cards in play order
 * @param {number} leaderIndex - Index of player who led (0-3)
 * @returns {number} Winner index (0-3 relative to leader)
 */
export function evaluateTrick(trick, leaderIndex = 0) {
  if (trick.length !== 4) throw new Error('Trick must have 4 cards');

  const ledSuit = trick[0].suit;
  let winningCard = trick[0];
  let winnerRelative = 0; // Relative to leader

  for (let i = 1; i < 4; i++) {
    const card = trick[i];
    const cmp = card.compare(winningCard, ledSuit);
    if (cmp > 0) {
      winningCard = card;
      winnerRelative = i;
    }
  }

  return (leaderIndex + winnerRelative) % 4;
}

/**
 * Check if a bid is valid given previous bids
 * @param {number} bid - Proposed bid (0-13)
 * @param {number[]} previousBids - Bids already made by other players (length 4, may contain undefined)
 * @param {number} playerIndex - Current player index (0-3)
 * @returns {{valid: boolean, reason?: string}}
 */
export function validateBid(bid, previousBids, playerIndex) {
  // Type and range validation
  if (typeof bid !== 'number' || !Number.isInteger(bid) || bid < 0 || bid > 13) {
    return { valid: false, reason: 'Bid must be integer 0-13' };
  }

  // Create a complete bids array with 4 positions
  // previousBids may have undefined for players who haven't bid yet
  const allBids = [...previousBids, undefined, undefined, undefined, undefined];
  // Fill in the first 4 positions with existing bids
  const bidsArray = allBids.slice(0, 4);
  bidsArray[playerIndex] = bid;

  // Check if total of all bids would equal 13 (only when all 4 bids are set)
  const bidsSoFar = bidsArray.filter(b => b !== undefined).length;
  if (bidsSoFar === 4) {
    // All 4 players have placed bids
    const total = bidsArray.reduce((sum, b) => sum + (b || 0), 0);
    if (total === 13) {
      return { valid: false, reason: 'Total of all bids cannot equal 13' };
    }
  }

  return { valid: true };
}

/**
 * Calculate score for a single player's bid result
 * @param {number} bid - Player's bid
 * @param {number} tricksWon - Tricks actually won
 * @returns {number} Score (positive or negative)
 */
export function calculatePlayerScore(bid, tricksWon) {
  if (bid === 0) {
    // Nil bid: +10 if exactly 0 tricks, -10 if any tricks won
    return tricksWon === 0 ? 10 : -10;
  }

  if (tricksWon >= bid) {
    // Made bid: bid points + 0.1 per overtrick
    const overtricks = tricksWon - bid;
    return bid + overtricks * 0.1;
  } else {
    // Failed bid: negative bid value
    return -bid;
  }
}

/**
 * Calculate individual player scores
 * @param {number[]} bids - Array of 4 bids
 * @param {number[]} tricksWon - Array of 4 tricks won
 * @returns {{scores: number[], details: Array}}
 */
export function calculateIndividualScores(bids, tricksWon) {
  const details = [];
  const scores = [];
  for (let i = 0; i < 4; i++) {
    const score = calculatePlayerScore(bids[i], tricksWon[i]);
    scores.push(score);
    details.push({ player: i, bid: bids[i], tricks: tricksWon[i], score });
  }

  return { scores, details };
}

/**
 * Calculate partnership scores (legacy - for compatibility)
 * @param {number[]} bids - Array of 4 bids
 * @param {number[]} tricksWon - Array of 4 tricks won
 * @returns {{team0: number, team1: number, details: Array}}
 */
export function calculatePartnershipScores(bids, tricksWon) {
  const { scores, details } = calculateIndividualScores(bids, tricksWon);
  const team0 = scores[0] + scores[2];
  const team1 = scores[1] + scores[3];
  return { team0, team1, details, teamScores: [team0, team1] };
}

/**
 * Check if game is over (either team reached target)
 * @param {number} team0Score - Cumulative team 0 score
 * @param {number} team1Score - Cumulative team 1 score
 * @param {number} target - Target score (default 51)
 * @returns {{over: boolean, winner?: 0|1}}
 */
export function checkGameOver(team0Score, team1Score, target = 51) {
  if (team0Score >= target) return { over: true, winner: 0 };
  if (team1Score >= target) return { over: true, winner: 1 };
  return { over: false };
}

/**
 * Get game phase name from state
 */
export const PHASES = {
  LOBBY: 'lobby',
  DEALING: 'dealing',
  BIDDING: 'bidding',
  PLAYING: 'playing',
  TRICK_END: 'trick_end',
  ROUND_END: 'round_end',
  GAME_OVER: 'game_over'
};

export default {
  getValidPlays,
  evaluateTrick,
  validateBid,
  calculatePlayerScore,
  calculateIndividualScores,
  calculatePartnershipScores, // Legacy - kept for compatibility
  checkGameOver,
  PHASES
};