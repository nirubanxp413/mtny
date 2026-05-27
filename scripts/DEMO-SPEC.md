# mtny demo video spec

A good mtny demo should read as a **product walkthrough**, not a stress test. Viewers should always see **content on the 1920×1080 slide** and understand what action just happened.

## Preconditions

- Chromium with `chrome://flags/#canvas-draw-element` enabled (or `--enable-features=CanvasDrawElement`)
- `layoutsubtree` **HTML attribute** on `<canvas>` (required for `drawElementImage`)
- Dev server running; **mtny** tab selected

## Beat sheet (~45 seconds)

| # | Duration | What the viewer sees | Action |
|---|----------|----------------------|--------|
| 1 | 3s | Full UI: banner, toolbar, slide with **multiple visible objects** (text, table, shape, chart, embeds) | Hold on loaded slide; verify canvas is painted (not empty gray) |
| 2 | 6s | New **text box** appears, caret blinking, typed characters | Click **Text** → type a short sentence |
| 3 | 7s | **Table** with data; column boundary drag changes width | Click **Table** → edit a cell → drag column resize handle |
| 4 | 8s | **Text block moves** across slide; blue selection chrome | Select text → drag **top drag strip** to new position |
| 5 | 5s | **Shape** with label; label updates after edit | **Shape** → double-click → type in label |
| 6 | 5s | **Chart** bars visible on slide | **Chart** |
| 7 | 6s | **p5 embed** animating inside slide | **p5 embed**; wait for animation frames |
| 8 | 5s | Z-order change obvious (object jumps in front) | Select item → **Forward** |
| 9 | 3s | Whole composition | Slow pause on final slide |

## Quality bar

- **No blank slide** — if objects are not painted, stop and fix before recording
- **Pause 500–800ms** after each toolbar click so layout/paint completes
- **Prefer toolbar + handles** over blind canvas coordinates
- **Typed text** must be human-readable (short phrase, not lorem wall)
- **Mouse moves** use `steps` so movement is visible in the recording

## Automated checks before capture

1. `canvas.hasAttribute('layoutsubtree') === true`
2. Sample pixel inside first text block ≠ slide background `#f1f5f9`
3. First `[data-mtny-id]` has `offsetWidth > 0`
