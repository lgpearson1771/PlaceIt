# Step 2 — Core Editor Gaps + Content & Export (Phases 2 & 4)

> **Paste this entire block as a single Plan Mode message.**
> **The agent will plan both phases together, then implement them with parallel sub-agents.**

## Prompt

```
[[PLAN]] Implement two parallel workstreams for PlaceIt. Refer to `plan.md` for the phased plan and the research report for gap details. Phase 1 (testing) is complete — all new features must ship with Vitest unit tests and Playwright E2E tests.

--- WORKSTREAM A: Core Editor Gaps (Phase 2) ---

**Undo/Redo:**
- Implement a history system — evaluate full-state snapshots (simpler) vs command pattern (more memory-efficient) and choose the best approach for our Zustand architecture
- Track furniture additions, removals, position/rotation/scale changes, and floor plan changes
- Wire up Ctrl+Z / Ctrl+Y (Cmd on Mac) keyboard shortcuts in useKeyboard.ts
- Replace the console.log placeholders in Toolbar.tsx with real undo/redo actions
- Disable undo/redo buttons when history is empty
- Write Vitest tests for the history store and E2E tests for undo/redo flows

**Snap-to-Grid:**
- Snap furniture position to grid on drag end in FurnitureItem2D.tsx
- Use the existing gridSize from editorStore (20px default)
- Only snap when grid is visible (gridVisible state)
- Add visual snap feedback (subtle guide lines or position rounding indicator)
- Hold Shift to temporarily disable snapping for fine positioning
- Write tests for snap math and E2E drag-snap behavior

**Copy/Paste/Duplicate:**
- Ctrl+C copies selected furniture to clipboard (in-memory, not system clipboard)
- Ctrl+V pastes with a small offset (+20px, +20px) so it's visible
- Ctrl+D duplicates in-place with offset
- Support multi-paste (paste same item repeatedly)
- Write tests for copy/paste state and E2E keyboard flows

--- WORKSTREAM B: Content & Export Expansion (Phase 4) ---

**Furniture Catalog Expansion (target: 30+ items total):**
- Add bathroom items: toilet, bathtub, shower stall, bathroom sink, vanity
- Add kitchen items: refrigerator, stove/oven, dishwasher, kitchen sink, kitchen island
- Add lighting: floor lamp, table lamp, ceiling light
- Add seating: dining chair, bar stool, office chair
- Add misc: area rug, potted plant, TV/monitor, washer, dryer
- Each item needs: FurnitureDefinition entry with realistic cm dimensions, an SVG thumbnail (top-down view, matching existing style), and a GLB placeholder model (use the existing generate-placeholder-models.js pattern)
- Populate the currently-empty "lighting" and "other" categories
- Write Vitest tests verifying all catalog items have valid definitions, thumbnails, and model paths

**SVG Export:**
- Export the 2D canvas as SVG — furniture rectangles with labels, dimensions, and positions
- Include a scale reference in the SVG output
- Add to ExportModal as a new export option

**PDF Export:**
- Generate a print-ready PDF with the floor plan layout
- Evaluate lightweight options: jsPDF, or render SVG to PDF
- Include project title, date, and furniture list with dimensions
- Add to ExportModal as a new export option

Write Vitest tests for SVG/PDF generation and E2E tests for the export flows.

Plan both workstreams together, noting which files are shared (e.g., ExportModal.tsx, package.json) so sub-agents don't conflict during implementation.
```

## After Plan Is Approved

Switch out of Plan Mode (Shift+Tab), then say: **"Implement Step 2 (Phases 2 and 4)"**

## Dependencies

- ✅ Step 1 / Phase 1 (Testing Foundation) must be complete

## Done When

**Phase 2:**
- Undo/Redo works via toolbar buttons and Ctrl+Z/Y
- Furniture snaps to grid when dragged (skippable with Shift)
- Ctrl+C/V/D copy/paste/duplicate works

**Phase 4:**
- Furniture catalog has 30+ items across all 6 categories (including lighting and other)
- Each new item has SVG thumbnail and GLB placeholder model
- SVG export produces valid SVG with furniture layout
- PDF export produces a print-ready PDF
- ExportModal shows all 5 options (PNG, JSON, Import, SVG, PDF)

**Both:**
- All new Vitest tests pass
- All new Playwright E2E tests pass
- All existing tests still pass (no regressions)
