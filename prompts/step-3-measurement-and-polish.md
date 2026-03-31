# Step 3 — Measurement & Spatial + Persistence & Polish (Phases 3 & 5)

> **Paste this entire block as a single Plan Mode message.**
> **The agent will plan both phases together, then implement them with parallel sub-agents.**

## Prompt

```
[[PLAN]] Implement two parallel workstreams for PlaceIt. Refer to `plan.md` for full context. Phases 1-2 are complete (testing + undo/redo + snap-to-grid + copy/paste). All new features must integrate with undo/redo and ship with tests.

--- WORKSTREAM A: Measurement & Spatial Tools (Phase 3) ---

**Rulers:**
- Add horizontal ruler (top of canvas) and vertical ruler (left of canvas) showing real-world dimensions
- Use the existing cm↔px scale (1cm = 2px) and respond to zoom/pan changes
- Show tick marks with labels at sensible intervals based on zoom level
- Style consistently with the dark theme

**Distance Measurement Tool:**
- New tool mode: click two points on the canvas to draw a measurement line
- Display the distance in cm between the points
- Measurement lines persist until dismissed, integrate with undo/redo
- Add to toolbar or editor controls

**Dimension Labels on Furniture:**
- When a furniture item is selected or hovered, show W×D dimensions in cm near the item
- Non-intrusive — small label that doesn't interfere with editing

**Collision/Overlap Detection:**
- Detect when furniture items overlap using bounding-box intersection (accounting for rotation)
- Visual feedback: red border or warning highlight on overlapping items
- Optional: show overlap warning in status bar or tooltip
- This should be a visual aid only, not block placement

--- WORKSTREAM B: Persistence & Polish (Phase 5) ---

**Auto-Save to localStorage:**
- Periodically auto-save the current project state (floor plan + furniture + undo history) to localStorage or IndexedDB
- On app load, detect existing saved state and offer to restore it
- Show a subtle "Saved" indicator in the toolbar after auto-save
- Add beforeunload warning if there are unsaved changes
- Handle storage quota limits gracefully (floor plan images as data URLs can be large)

**Keyboard Shortcut Help Panel:**
- Press `?` to open a shortcuts cheat sheet modal
- Document all shortcuts: Delete, Escape, R, Arrow keys, Ctrl+Z/Y, Ctrl+C/V/D, Space+drag, scroll zoom, and any new ones added in Phases 2-3
- Style as a clean grid/table matching the existing modal design

**Accessibility Foundations:**
- Add ARIA labels to all toolbar buttons, sidebar controls, and modal elements
- Ensure focus management in modals (trap focus, return focus on close)
- Add skip-to-content link for keyboard navigation
- Ensure all interactive elements are keyboard-reachable

**i18n Foundations:**
- Extract all hardcoded English strings into a translation file/object
- Set up a lightweight i18n approach (react-i18next or a simple context-based solution)
- Provide English as the default locale
- Don't need to add other languages yet — just make the strings extractable

**Dead Code Cleanup:**
- Remove unused `ViewMode` type from types/editor.ts
- Remove or wire up unused `activeTool` state from uiStore.ts

Plan both workstreams together, noting which files are shared (e.g., Toolbar.tsx, useKeyboard.ts, uiStore.ts) so sub-agents don't conflict during implementation. Write Vitest and Playwright tests for all new features.
```

## After Plan Is Approved

Switch out of Plan Mode (Shift+Tab), then say: **"Implement Step 3 (Phases 3 and 5)"**

## Dependencies

- ✅ Step 1 / Phase 1 (Testing Foundation) must be complete
- ✅ Step 2 / Phase 2 (Core Editor Gaps) must be complete — undo/redo needed for measurement tool and auto-save

## Done When

**Phase 3:**
- Rulers appear on top and left edges of the canvas, responding to zoom/pan
- Distance measurement tool lets users click two points and see cm distance
- Selected furniture shows dimension labels (W×D cm)
- Overlapping furniture items show visual warning (red border)
- All new features integrate with undo/redo

**Phase 5:**
- App auto-saves periodically and offers restore on reload
- `?` key opens keyboard shortcut cheat sheet
- All toolbar buttons and modals have ARIA labels
- Focus is trapped in open modals
- All English strings are extracted to a translation structure
- Unused ViewMode type and activeTool state are cleaned up

**Both:**
- All new Vitest tests pass
- All new Playwright E2E tests pass
- All existing tests still pass (no regressions)
