# PlaceIt 🏠

A free, open-source, browser-based floor plan editor. Upload your apartment's floor plan, drag and drop furniture, and visualize your layout in real-time 3D.

## Features

### Core Editor
- 📷 **Upload Floor Plans** — Import images directly or extract them from apartment listing URLs
- 🪑 **35+ Furniture Items** — Pre-built catalog across 8 categories (seating, tables, beds, storage, bathroom, kitchen, lighting, other)
- 🔄 **Drag, Drop, Rotate, Scale** — Place and arrange furniture freely on the 2D canvas
- 🏗️ **Real-Time 3D Preview** — Live 3D visualization synced with the 2D editor
- 📐 **Snap-to-Grid** — Furniture snaps to grid lines for precise placement (hold Shift to disable)
- ↩️ **Undo / Redo** — Full history with Ctrl+Z / Ctrl+Y support
- 📋 **Copy / Paste / Duplicate** — Ctrl+C, Ctrl+V, Ctrl+D for quick furniture duplication

### Measurement & Spatial Tools
- 📏 **Canvas Rulers** — Horizontal and vertical rulers showing real-world cm dimensions
- 📐 **Distance Measurement** — Click two points to measure distance in cm (press M to toggle)
- 📊 **Dimension Labels** — Selected furniture shows W×D dimensions in cm
- ⚠️ **Collision Detection** — Visual red highlight when furniture items overlap

### AI-Powered
- 📸 **Photo to 3D** — Upload a photo of your own furniture and convert it to a 3D model via AI (Hugging Face TripoSR)
- ✨ **Floor Plan Cleaning** — AI-powered removal of existing furniture from floor plan images (segmentation + LaMa inpainting)

### Export & Persistence
- 🖼️ **Export as PNG** — High-res screenshot of the 2D canvas
- 📄 **Export as SVG** — Vector graphic with furniture layout and scale reference
- 📑 **Export as PDF** — Print-ready document with floor plan and furniture list
- 💾 **Export / Import JSON** — Full project save and restore
- 💾 **Auto-Save** — Automatic save to localStorage every 30 seconds with session restore on reload

### Polish & Accessibility
- ⌨️ **Keyboard Shortcuts** — Full shortcut support with help panel (press ?)
- ♿ **Accessibility** — ARIA labels, focus trap in modals, skip-to-content link
- 🌐 **i18n Ready** — All UI strings extracted via react-i18next (English default, translation-ready)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript 5.9 |
| Build | Vite 8 |
| 2D Canvas | Konva.js + react-konva |
| 3D Preview | Three.js + React Three Fiber + Drei |
| State | Zustand 5 + zundo (undo/redo) |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| AI Services | Hugging Face Spaces (Gradio REST API) |
| i18n | react-i18next |
| Unit Tests | Vitest (247 tests) |
| E2E Tests | Playwright (52 tests) |

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Scripts

```bash
npm run dev        # Start dev server
npm run build      # Build for production
npm test           # Run unit/integration tests (Vitest)
npm run test:watch # Run tests in watch mode
npm run test:e2e   # Run E2E tests (Playwright)
```

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Delete` / `Backspace` | Remove selected furniture |
| `R` | Rotate 45° |
| `↑` `↓` `←` `→` | Nudge position (5px) |
| `Ctrl+Z` | Undo |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Redo |
| `Ctrl+C` | Copy selected |
| `Ctrl+V` | Paste |
| `Ctrl+D` | Duplicate |
| `M` | Toggle measurement tool |
| `Shift` (hold) | Disable grid snapping |
| `Space` + drag | Pan canvas |
| `Scroll` | Zoom in/out |
| `Escape` | Deselect / Cancel |
| `?` | Show keyboard shortcuts |

## License

MIT
