# Game UX Improvement Plan

## Objectives
- Make onboarding intuitive with an animated tutorial.
- Reposition player card to bottom for realistic feel.
- Enable drag-and-drop rearrangement of cards.
- Clarify game steps and UI flow.
- Fix sound and settings functionality.
- Ensure mobile-friendly responsive design.

## Tasks

1. **Animated Tour**
   - Create a tour component using existing UI library.
   - Sequence steps: welcome screen -> card placement -> drag cards -> set target -> start game.
   - Store tour state in local storage; hide after completion.
   - File: `src/ui/Tour.js`, adjust `App` entry to show on first launch.

2. **Card Positioning**
   - Move card container from right side to bottom of screen.
   - Update CSS (`src/ui/cards.css`) and layout in `GameBoard.js`.
   - Ensure responsive behavior for mobile.

3. **Draggable Cards**
   - Implement drag-and-drop using HTML5 Drag API or a library.
   - Update `Card` component (`src/ui/Card.js`) to handle drag events.
   - Persist card order in game state.

4. **Step Clarity**
   - Review tutorial and UI copy; simplify instructions.
   - Add tooltips or inline hints where needed.
   - Adjust `GameState` logic to guide user steps.

5. **Sound & Settings**
   - Verify audio elements are correctly imported and triggered.
   - Fix settings panel (`src/ui/SettingsPanel.js`) to control sound, music, notifications.
   - Ensure settings persist across sessions.

6. **Mobile Responsiveness**
   - Conduct viewport testing; adjust CSS breakpoints.
   - Ensure touch targets are adequate for drag and taps.
   - Test on mobile devices or emulators.

## Files to Modify
- `src/ui/Tour.js` (new)
- `src/ui/cards.css` (layout adjustments)
- `src/ui/GameBoard.js` (container reposition)
- `src/ui/Card.js` (drag handling)
- `src/ui/SettingsPanel.js` (sound controls)
- `src/main.js` (tour launch condition)
- possibly `src/core/GameState.js` (state for card order)

## Acceptance Criteria
- New users see an animated tour that explains how to play.
- Player card is displayed at bottom, sized appropriately.
- Cards can be dragged and reordered; order persists.
- Game steps are clear; tutorial guides through them.
- Sound and settings work and are configurable.
- UI is responsive and functional on mobile browsers.

## Timeline
- Week 1: Tour component and card positioning.
- Week 2: Drag-and-drop and UI clarity.
- Week 3: Sound/settings fixes and mobile testing.