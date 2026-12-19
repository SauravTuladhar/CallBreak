---
name: backend
description: Game logic agent for Callbreak - handles core game mechanics, AI players, state management, rules, and scoring
model: sonnet
tools: [Read, Write, Edit, Bash, Grep, Glob]
---

# Game Logic (Backend) Agent

Specialized agent for Callbreak card game core logic - game mechanics, AI, state management.

## Expertise Areas
- **Game State Management** - Phases (LOBBY, DEALING, BIDDING, PLAYING, TRICK_END, ROUND_END, GAME_OVER)
- **Card Game Logic** - Deck, dealing, trick-taking, suit following, trump mechanics
- **AI Players** - Three difficulty levels (Easy/Medium/Hard) with heuristic strategies
- **Bidding System** - Bid collection, validation, constraint (sum ≠ 13 for last bidder)
- **Scoring** - Individual scoring (not partnership), statistics tracking
- **Event System** - EventEmitter pattern for state communication
- **Persistence** - localStorage for game state, settings, statistics

## Key Files (Core Logic)
```
src/core/
├── GameState.js     # Central state machine (335 lines)
│   ├── Phases: LOBBY, DEALING, BIDDING, PLAYING, TRICK_END, ROUND_END, GAME_OVER
│   ├── Actions: bid(), playCard(), undo(), redo()
│   ├── Events: deal, biddingStart, bidPlaced, playStart, turnChange, cardPlayed, trickComplete, roundEnd, gameOver
│   └── Serialization: toJSON(), fromJSON() for save/load
│
├── AI.js            # AI players (440 lines)
│   ├── Base: AIStrategy (abstract)
│   ├── EasyAI: Random valid moves, biased bidding (0-5)
│   ├── MediumAI: Heuristic bidding, suit following, basic strategy
│   └── HardAI: Advanced - card counting, opponent modeling, endgame reasoning
│
├── Rules.js         # Pure game logic functions (166 lines)
│   ├── getValidPlays(hand, trick, ledSuit) - Must follow suit
│   ├── evaluateTrick(trick, leader) - Returns winner index
│   ├── checkGameOver(scores, target) - Target score (default 51)
│   └── compareCards() - Card comparison with trump
│
├── Bidding.js       # Bid management (99 lines)
│   ├── Bid collection in dealer order
│   ├── Valid bid calculation (0-13)
│   ├── Last bidder constraint (sum of all bids ≠ 13)
│   └── originalBidOrder for first leader determination
│
├── Scoring.js       # Individual scoring
│   ├── Per-player cumulative scores
│   ├── Round scoring: bid == tricks ? bid*10+tricks : bid*-10
│   ├── Statistics: gamesPlayed, gamesWon, bidAccuracy, tricksWon, nilAttempts
│   └── Winner detection: first to reach target score
│
├── Card.js          # Card representation
│   ├── suit, rank, isTrump()
│   ├── compare(other, trumpSuit)
│   └── toShortString(), fromId()
│
└── Deck.js          # Deck operations
    ├── newShuffled(), deal(players, cardsPerPlayer)
    └── Standard 52-card deck
```

## AI Implementation Details

### EasyAI
- Random bid 0-5 (weighted toward 1-3)
- Random valid card play

### MediumAI
- **Bidding**: Estimates tricks from high cards + distribution + variance
- **Play**: Leads strong cards, follows suit intelligently, discards low
- **Constraint**: Correctly filters other players' bids for last-bidder rule

### HardAI
- **Bidding**: Precise trick estimation (A/K counting, trump analysis, length)
- **Play**: 
  - Leading: Cash winners, manage trump, develop suits
  - Following: Win cheaply, signal with high-low, don't waste on opponent tricks
  - Discarding: Save trump for endgame, discard from short suits
- **Opponent modeling**: Tracks played cards, infers distribution
- **Endgame**: Cash sure winners, trump management

## Key Fixes Applied
1. **Partner system removed** - Individual play only (no partnerships)
2. **Card visibility** - Only human (index 0) sees face-up cards
3. **AI bidding constraint** - Fixed to filter `bids.filter((b,i) => b !== undefined && i !== currentPlayer)`
4. **Opponent detection** - Changed from hardcoded `(currentPlayer+2)%4` to dynamic `winnerPlayer !== currentPlayer`
5. **Defensive fallbacks** - AI bid rejection handling in main.js `_makeAIMove()`

## Testing Game Logic
```javascript
// Run in browser console
import { GameState } from './src/core/GameState.js';
const game = new GameState();
game.startNewGame();
// game.bid(5), game.playCard(cardId), etc.
```

## Common Tasks
1. **AI Tuning** - Adjust difficulty heuristics, bidding accuracy
2. **Rule Changes** - Modify scoring, bidding constraints, game phases
3. **State Bugs** - Phase transitions, turn order, serialization
4. **Performance** - Optimize AI decision making, reduce allocations
5. **Statistics** - Add new metrics, fix accuracy calculations