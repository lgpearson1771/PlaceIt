# Step 1 — Testing Foundation (Phase 1)

> **Run this first. Everything else depends on it.**
> **This is a single prompt — paste the entire block into Plan Mode.**

## Prompt

```
[[PLAN]] Set up the testing foundation for PlaceIt. Refer to `plan.md` for full project context and the research report at `research/please-evaluate-the-full-scope-and-implementation-.md` for the codebase analysis.

**Vitest (unit/integration):**
- Install vitest, @testing-library/react, @testing-library/jest-dom, jsdom
- Configure in vite.config.ts with jsdom environment
- Add `test` script to package.json
- Write unit tests for all 3 Zustand stores (editorStore, furnitureStore, uiStore) — cover every action and edge case
- Write unit tests for all utility modules (geometry.ts, imageProcessing.ts, export.ts)
- Write unit tests for furnitureCatalog.ts (lookup functions, category filtering)
- Write integration tests for hooks (useKeyboard, useFurniture, useFloorPlan, useExport) using @testing-library/react renderHook
- Write unit tests for service modules where feasible (urlScraper URL validation/parsing, modelLoader cache behavior) — mock fetch for external calls

**Playwright (E2E):**
- Install @playwright/test, configure playwright.config.ts
- Add `test:e2e` script to package.json
- Write E2E tests for: app loads, floor plan upload via file input, furniture placement from sidebar, furniture drag/selection/deletion, keyboard shortcuts (Delete, R, Arrow keys, Escape), export modal opens with all 3 options, 3D preview panel renders and toggles, grid toggle works, URL extractor modal opens

Ensure all tests pass before marking done. Do NOT modify any existing application code — only add test infrastructure and test files.
```

## After Plan Is Approved

Switch out of Plan Mode (Shift+Tab), then say: **"Implement Phase 1"**

## Dependencies

None — this is the first step.

## Done When

- `npm test` runs Vitest and all unit/integration tests pass
- `npm run test:e2e` runs Playwright and all E2E tests pass
- Zero changes to existing application source code
