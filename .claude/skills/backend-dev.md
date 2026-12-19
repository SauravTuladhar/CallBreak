---
name: backend-dev
description: Backend/game logic development workflow for Callbreak - AI, rules, scoring, state management
---

# Backend/Game Logic Development Skill

## When to Use
- AI behavior changes (bidding, card play strategies)
- Rule modifications (scoring, bidding constraints, trick evaluation)
- State management bugs (phase transitions, serialization)
- Statistics/analytics changes
- Performance optimization of game logic

## Workflow

### 1. Understand the Issue
```
Read relevant files:
- src/core/AI.js (all AI strategies)
- src/core/Rules.js (pure game logic)
- src/core/GameState.js (state machine)
- src/core/Scoring.js (scoring, statistics)
- src/core/Bidding.js (bid management)
- src/main.js (AI coordination, _makeAIMove)
```

### 2. Diagnose
- Add console.log to AI decision points
- Test with specific game states
- Verify phase transitions emit correct events
- Check serialization round-trip (toJSON/fromJSON)

### 3. Implement Fix
Follow existing patterns:
- Pure functions in Rules.js (no side effects)
- EventEmitter for state changes
- AI strategies extend AIStrategy base class
- Defensive fallbacks in main.js _makeAIMove()
- Correct bid constraint: `bids.filter((b,i) => b !== undefined && i !== currentPlayer)`

### 4. Verify
- Unit test pure functions (Rules, Scoring)
- Manual game play test
- AI vs AI simulation
- Save/load game state

## Key Patterns

### AI Strategy Structure (AI.js)
```javascript
export class AIStrategy {
  constructor(difficulty) { this.difficulty = difficulty; }
  makeBid(hand, gameState) { throw new Error('Not implemented'); }
  playCard(hand, validPlays, gameState) { throw new Error('Not implemented'); }
}

export class MediumAI extends AIStrategy {
  makeBid(hand, gameState) {
    const estimate = this.estimateTricks(hand, gameState);
    // Last bidder constraint - FIXED VERSION:
    const bids = gameState.bidding || [];
    const otherBids = bids.filter((b, i) => b !== undefined && i !== gameState.currentPlayer);
    if (otherBids.length === 3) {
      const sumOther = otherBids.reduce((a, b) => a + b, 0);
      if (bid === 13 - sumOther) bid = Math.max(0, bid - 1);
    }
    return bid;
  }
}
```

### Opponent Detection (FIXED)
```javascript
// OLD (hardcoded partner index):
const opponentIndex = (gameState.currentPlayer + 2) % 4;

// NEW (dynamic - any player winning who isn't us):
const leader = gameState.trickLeader || 0;
const winnerIdx = trick.reduce((best, card, i) => 
  card.compare(trick[best], trick[0].suit) > 0 ? i : best, 0);
const winnerPlayer = (leader + winnerIdx) % 4;
const opponentWinning = winnerPlayer !== gameState.currentPlayer;
```

### Game State Phase Transitions
```javascript
// GameState.js - Always emit events after state changes
_startBidding() {
  this.phase = PHASES.BIDDING;
  this.bidding.startNewRound(this.dealerIndex);
  this.currentPlayer = this.bidding.getCurrentBidder();
  this.emit('biddingStart', { currentBidder: this.currentPlayer, bids: this.bidding.getBids() });
}

// Main.js listens and coordinates AI
this.gameState.on('biddingStart', () => this._startAITurnHandler());
this.gameState.on('turnChange', () => this._startAITurnHandler());
```

### Defensive AI Fallback (main.js)
```javascript
async _makeAIMove(playerIndex) {
  try {
    const bid = ai.makeBid(hand, gameStateForAI);
    const result = this.gameState.bid(bid);
    if (!result.success) {
      // Fallback to valid bid
      const validBids = this.gameState.bidding.getValidBids();
      this.gameState.bid(validBids[Math.floor(Math.random() * validBids.length)]);
    }
  } catch (error) {
    // Prevent game stall
  }
}
```

## Testing Game Logic
```bash
# Quick unit test in browser console
import { GameState } from './src/core/GameState.js';
import { getValidPlays, evaluateTrick } from './src/core/Rules.js';

const game = new GameState();
game.startNewGame();
// Test bidding
game.bid(5);
// Test play
game.playCard(cardId);
```

## Common Issues & Fixes
| Issue | Fix |
|-------|-----|
| AI not bidding | Check `_startAITurnHandler()` called on `biddingStart` |
| AI not playing | Check `_startAITurnHandler()` called on `turnChange` in PLAYING |
| Bid constraint wrong | Use `bids.filter((b,i) => b !== undefined && i !== currentPlayer)` |
| Partner logic | Remove all `(player+2)%4` references - individual play only |
| Card visibility | `_renderHand` uses `faceUp: playerIndex === 0` |
| Serialization fails | Ensure all classes have `toJSON()` and `fromJSON()` |