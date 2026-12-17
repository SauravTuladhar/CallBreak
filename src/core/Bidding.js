/**
 * Bidding management for Callbreak
 * Handles bid collection, validation, turn order
 */
import { validateBid } from './Rules.js';

export class BiddingManager {
  constructor() {
    this.bids = [undefined, undefined, undefined, undefined];
    this.currentBidder = 0; // Player index whose turn to bid
    this.dealerIndex = 0;   // Dealer for this round
    this.bidOrder = [];     // Order of bidding (starts left of dealer)
    this.originalBidOrder = []; // Preserved for determining first leader
  }

  startNewRound(dealerIndex) {
    this.dealerIndex = dealerIndex;
    this.bids = [undefined, undefined, undefined, undefined];
    // Bidding starts with player to dealer's left (dealerIndex + 1) % 4
    this.currentBidder = (dealerIndex + 1) % 4;
    this.bidOrder = [];
    this.originalBidOrder = [];
    for (let i = 0; i < 4; i++) {
      const player = (this.dealerIndex + 1 + i) % 4;
      this.bidOrder.push(player);
      this.originalBidOrder.push(player);
    }
  }

  getCurrentBidder() { return this.currentBidder; }

  getBids() { return [...this.bids]; }

  getBidOrder() { return [...this.bidOrder]; }

  getOriginalBidOrder() { return [...this.originalBidOrder]; }

  isComplete() { return this.bids.every(b => b !== undefined); }

  /**
   * Place a bid for current player
   * @returns {{success: boolean, reason?: string, nextBidder?: number}}
   */
  placeBid(bid) {
    const player = this.currentBidder;
    const validation = validateBid(bid, this.bids, player);

    if (!validation.valid) {
      return { success: false, reason: validation.reason };
    }

    this.bids[player] = bid;
    this.bidOrder = this.bidOrder.filter(p => p !== player);

    if (this.isComplete()) {
      this.currentBidder = -1; // No more bidders
      return { success: true, nextBidder: null };
    }

    // Next bidder in order
    this.currentBidder = this.bidOrder[0];
    return { success: true, nextBidder: this.currentBidder };
  }

  /**
   * Get valid bid range for current player (for UI hints)
   * @returns {number[]} Valid bids
   */
  getValidBids() {
    const player = this.currentBidder;

    const valid = [];
    for (let bid = 0; bid <= 13; bid++) {
      const validation = validateBid(bid, this.bids, player);
      if (validation.valid) valid.push(bid);
    }
    return valid;
  }

  /**
   * Force a bid (for AI or when last bidder must change)
   * Returns the forced bid
   */
  forceBid(bid) {
    return this.placeBid(bid);
  }

  toJSON() {
    return {
      bids: [...this.bids],
      currentBidder: this.currentBidder,
      dealerIndex: this.dealerIndex,
      bidOrder: [...this.bidOrder],
      originalBidOrder: [...this.originalBidOrder]
    };
  }

  static fromJSON(data) {
    const mgr = new BiddingManager();
    mgr.bids = data.bids;
    mgr.currentBidder = data.currentBidder;
    mgr.dealerIndex = data.dealerIndex;
    mgr.bidOrder = data.bidOrder;
    mgr.originalBidOrder = data.originalBidOrder || data.bidOrder; // backward compat
    return mgr;
  }
}

export default BiddingManager;