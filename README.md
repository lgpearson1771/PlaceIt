# PlaceIt 🏠

A free, open-source, browser-based floor plan editor. Upload your apartment's floor plan, drag and drop furniture, and visualize your layout in 3D.

## Features

- 📷 **Upload Floor Plans** — Import images of floor plans or extract them from apartment listing URLs
- 🪑 **Furniture Library** — 10+ pre-built furniture items with accurate dimensions
- 🔄 **Drag, Drop, Rotate** — Place and arrange furniture freely on the 2D canvas
- 🏗️ **3D Preview** — Real-time 3D visualization of your layout
- 📸 **Custom Furniture** — Upload a photo of your own furniture and convert it to a 3D model via AI
- 💾 **Export** — Save your layout as PNG or JSON, import previous projects

## Tech Stack

- React + TypeScript + Vite
- Konva.js (2D canvas editor)
- Three.js via React Three Fiber (3D preview)
- Zustand (state management)
- Tailwind CSS (styling)
- Hugging Face Spaces (AI image-to-3D)

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## License

MIT
