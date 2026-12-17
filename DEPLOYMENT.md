# Vercel Deployment Guide

## Overview
This Callbreak card game is a **static SPA** (Single Page Application) with ES modules. No build step or bundler is required — Vercel serves the `src/` directory directly.

## Deployment Steps

### Option 1: Vercel Dashboard (Recommended)

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Callbreak card game"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **Connect to Vercel**
   - Go to https://vercel.com
   - Click "Add New Project"
   - Import your GitHub repository
   - Vercel auto-detects it's a static site

3. **Framework Settings**
   - **Framework Preset**: "Other" (no framework)
   - **Root Directory**: `.` (or leave blank)
   - **Build Command**: `echo 'Static site - no build needed'` (or leave empty)
   - **Output Directory**: `src`

4. **Environment Variables** (optional)
   - No environment variables needed for local game

5. **Deploy**
   - Click "Deploy"
   - Wait 1-2 minutes for deployment

6. **Result**
   - Your game will be at: `https://your-project.vercel.app`
   - OR with custom domain: `https://callbreak.game`

### Option 2: Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

### Option 3: Manual Drag & Drop

1. Go to https://vercel.com/new
2. Click "Deploy" → "Drag and drop"
3. Drag the entire project folder
4. Wait for deployment

## Project Structure

```
src/                    ← Served by Vercel
│
├── index.html          ← Entry point
├── main.js             ← Game logic (ES module)
├── styles/             ← CSS with design tokens
│   └── main.css        ← 1611 lines, design system
│
├── core/               ← Game logic modules
│   ├── GameState.js    ← Central game state
│   ├── AI.js           ← 3 difficulty AI players
│   ├── Rules.js        ← Trick evaluation, valid moves
│   └── Bidding.js      ← Bid collection & validation
│
├── ui/                 ← UI components
│   ├── GameBoard.js    ← Board, players, hands
│   ├── BiddingUI.js    ← Bid interface
│   ├── Scoreboard.js   ← Scores & history
│   ├── SettingsPanel.js← Settings & themes
│   └── RulesModal.js   ← Rules help
│
└── utils/              ← Helpers
    ├── EventEmitter.js ← Event system
    ├── SoundManager.js ← Web Audio API sounds
    └── Storage.js      ← localStorage persistence
```

## Vercel Configuration

The `vercel.json` file is pre-configured:

```json
{
  "buildCommand": "echo 'Static site - no build needed'",
  "outputDirectory": "src",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/$1"
    }
  ]
}
```

## Post-Deployment

### Test Your Deployed Game
1. Visit your Vercel URL
2. Click "Local Game"
3. Place a bid during bidding phase
4. Verify cards become clickable
5. Observe AI players bid and play automatically

### Browser Compatibility
- **Chrome**: ✅ Tested and verified
- **Firefox**: ✅ Should work
- **Safari**: ✅ Should work
- **Mobile**: ✅ Responsive at 375px-480px breakpoints

### Features Working in Deployment
- ✅ AI bidding (3 difficulty levels)
- ✅ Human card selection
- ✅ Trick-taking gameplay
- ✅ Responsive layout (1100px, 900px, 768px, 600px, 480px)
- ✅ Dark/light/theme via CSS custom properties
- ✅ Sound effects (Web Audio API, no external files)
- ✅ localStorage statistics persistence
- ✅ Accessibility: reduce-motion, focus-visible, ARIA labels

### Known Limitations
- ⚠️ **Online multiplayer**: Not implemented (local single-player only)
- ⚠️ **AI difficulty tuning**: May need adjustment after deployment
- ⚠️ **Audio**: May be muted on first load depending on browser policy

## Troubleshooting

### White Screen on Deploy
- Ensure `src/` is the output directory
- Check that `main.js` is served with `text/javascript` or `module` type
- Verify no 404 errors in browser console

### Cards Not Clickable
- This was the original bug - fixed in `GameBoard.js` with `_renderAllHands()` calls
- Ensure Vercel serves the latest version (may need redeploy)

### AI Not Playing
- Fixed in `main.js` `_startAITurnHandler()` and `AI.js`
- Check browser console for AI turn logs

### Bidding UI Overlapping Cards
- Fixed in `main.css` with responsive positioning (150px/110px/90px)
- Verify the deployed version has the updated CSS

## License
MIT - free for personal and commercial use.

## Credits
- Design system: Teal primary (#2dd4bf), amber/gold accents
- Card rendering: Unicode suits (♠♥♦♣)
- Audio: Web Audio API synthesized sounds
- AI: Heuristic-based three difficulty levels