# konvaslides / mtny

Slide editor experiments: a **Konva + DOM overlay** editor and an **mtny** proof-of-concept using the experimental [HTML-in-Canvas](https://github.com/WICG/html-in-canvas) API.

## mtny POC (HTML-in-Canvas)

**Chromium only.** Enable the platform flag before running:

1. Open `chrome://flags/#canvas-draw-element`
2. Set **Enable the new drawElement API for Canvas** to **Enabled**
3. Restart the browser (Chrome Canary 149+ recommended)

```bash
npm install
npm run dev
```

Open the app and use the **mtny (HTML-in-Canvas)** tab.

### Slide

- Logical size: **1920×1080**
- Objects are real DOM nodes inside `<canvas layoutsubtree>`, composited with `drawElementImage` on `onpaint`

### Object types (POC)

| Type | Notes |
|------|--------|
| Text | `contentEditable`, wrapping via box resize |
| Table | Column/row resize handles |
| Shape | Double-click to edit inner label |
| Stack | CSS flex column/row with gap & padding |
| SVG | Inline SVG markup |
| Chart | Simple bar chart (HTML/CSS) |
| Embed | Animated p5-style / Three-style wireframe demos |

### Transforms

- Move (drag handle), resize (corner), rotate (top handle), z-order (forward/back)

## Legacy Konva editor

Use the **Konva (legacy)** tab — 1280×720 stage with `react-konva` + HTML overlays.

## Build

```bash
npm run build
```
