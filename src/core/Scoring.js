/**
 * Scoring system for Callbreak
 * Handles round scoring, cumulative scores, statistics
 */
import { calculatePlayerScore, calculateIndividualScores, checkGameOver } from './Rules.js';

export class Scoring {
  constructor(targetScore = 51) {
    this.targetScore = targetScore;
    this.playerScores = [0, 0, 0, 0]; // Cumulative scores per player
    this.roundHistory = [];   // Array of round results
  }

  /**
   * Process end of round scores
   * @param {number[]} bids - 4 bids
   * @param {number[]} tricksWon - 4 tricks won
   * @returns {Object} Round result with scores and game over check
   */
  processRound(bids, tricksWon) {
    const result = calculateIndividualScores(bids, tricksWon);
    for (let i = 0; i < 4; i++) {
      this.playerScores[i] += result.scores[i];
    }

    const roundRecord = {
      bids: [...bids],
      tricksWon: [...tricksWon],
      playerScores: [...result.scores],
      cumulativeScores: [...this.playerScores],
      details: result.details
    };

    this.roundHistory.push(roundRecord);

    // Check if any player reached target score
    let winner = -1;
    for (let i = 0; i < 4; i++) {
      if (this.playerScores[i] >= this.targetScore) {
        winner = i;
        break;
      }
    }

    return {
      ...roundRecord,
      gameOver: winner !== -1,
      winner,
      targetScore: this.targetScore
    };
  }

  getScores() { return [...this.playerScores]; }

  getHistory() { return [...this.roundHistory]; }

  getLeader() {
    let maxScore = -Infinity;
    let leader = -1;
    for (let i = 0; i < 4; i++) {
      if (this.playerScores[i] > maxScore) {
        maxScore = this.playerScores[i];
        leader = i;
      }
    }
    return { player: leader, margin: maxScore };
  }

  reset() {
    this.playerScores = [0, 0, 0, 0];
    this.roundHistory = [];
  }

  setTargetScore(target) { this.targetScore = target; }

  toJSON() {
    return {
      targetScore: this.targetScore,
      playerScores: this.playerScores,
      roundHistory: this.roundHistory
    };
  }

  static fromJSON(data) {
    const scoring = new Scoring(data.targetScore);
    scoring.playerScores = data.playerScores;
    scoring.roundHistory = data.roundHistory;
    return scoring;
  }
}

/**
 * Player statistics tracking
 */
export class Statistics {
  constructor() {
    this.gamesPlayed = 0;
    this.gamesWon = 0;
    this.totalRounds = 0;
    this.bidAccuracy = []; // Array of {bid, tricks, accurate}
    this.tricksWon = 0;
    this.nilAttempts = 0;
    this.nilSuccesses = 0;
  }

  recordRound(bid, tricksWon) {
    this.totalRounds++;
    this.tricksWon += tricksWon;
    const accurate = (bid === 0 && tricksWon === 0) || (bid > 0 && tricksWon >= bid);
    this.bidAccuracy.push({ bid, tricks: tricksWon, accurate });
    if (bid === 0) {
      this.nilAttempts++;
      if (tricksWon === 0) this.nilSuccesses++;
    }
  }

  recordGame(won) {
    this.gamesPlayed++;
    if (won) this.gamesWon++;
  }

  getWinRate() { return this.gamesPlayed > 0 ? this.gamesWon / this.gamesPlayed : 0; }

  getBidAccuracy() {
    if (this.bidAccuracy.length === 0) return 0;
    const accurate = this.bidAccuracy.filter(x => x.accurate).length;
    return accurate / this.bidAccuracy.length;
  }

  getAvgTricksPerRound() {
    return this.totalRounds > 0 ? this.tricksWon / this.totalRounds : 0;
  }

  getNilSuccessRate() {
    return this.nilAttempts > 0 ? this.nilSuccesses / this.nilAttempts : 0;
  }

  toJSON() {
    return {
      gamesPlayed: this.gamesPlayed,
      gamesWon: this.gamesWon,
      totalRounds: this.totalRounds,
      bidAccuracy: this.bidAccuracy,
      tricksWon: this.tricksWon,
      nilAttempts: this.nilAttempts,
      nilSuccesses: this.nilSuccesses
    };
  }

  static fromJSON(data) {
    const stats = new Statistics();
    Object.assign(stats, data);
    return stats;
  }
}

export default { Scoring, Statistics };