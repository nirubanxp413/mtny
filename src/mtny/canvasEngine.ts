import { SLIDE_H, SLIDE_W } from "./types";

export type PaintContext = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  dpr: number;
};

export function setupCanvasBackingStore(
  canvas: HTMLCanvasElement,
  displayWidth: number,
  displayHeight: number,
): number {
  const dpr = window.devicePixelRatio || 1;
  const scaleX = displayWidth > 0 ? displayWidth / SLIDE_W : 1;
  const scaleY = displayHeight > 0 ? displayHeight / SLIDE_H : 1;
  const fit = Math.min(scaleX, scaleY, 1);
  const cssW = SLIDE_W * fit;
  const cssH = SLIDE_H * fit;
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(SLIDE_W * dpr);
  canvas.height = Math.round(SLIDE_H * dpr);
  return dpr;
}

export function paintSlide(
  { ctx, dpr }: PaintContext,
  sortedIds: string[],
  idToRoot: Map<string, HTMLElement>,
  selectedId: string | null,
): void {
  if (!ctx.drawElementImage) return;

  ctx.reset();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, SLIDE_W, SLIDE_H);

  for (const id of sortedIds) {
    const el = idToRoot.get(id);
    if (!el) continue;
    const x = Number(el.dataset.x ?? 0);
    const y = Number(el.dataset.y ?? 0);
    const rot = Number(el.dataset.rotation ?? 0);

    ctx.save();
    ctx.translate(x, y);
    if (rot !== 0) {
      ctx.rotate((rot * Math.PI) / 180);
    }
    const matrix = ctx.drawElementImage(el, 0, 0);
    el.style.transform = matrix.toString();
    ctx.restore();
  }

  if (selectedId) {
    const sel = idToRoot.get(selectedId);
    if (sel) {
      const x = Number(sel.dataset.x ?? 0);
      const y = Number(sel.dataset.y ?? 0);
      const w = sel.offsetWidth;
      const h = sel.offsetHeight;
      const rot = Number(sel.dataset.rotation ?? 0);
      ctx.save();
      ctx.translate(x, y);
      if (rot !== 0) ctx.rotate((rot * Math.PI) / 180);
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-1, -1, w + 2, h + 2);
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

}

export function bindCanvasResize(
  canvas: HTMLCanvasElement,
  wrap: HTMLElement,
  onResize: (dpr: number) => void,
): () => void {
  const ro = new ResizeObserver(() => {
    const rect = wrap.getBoundingClientRect();
    const dpr = setupCanvasBackingStore(canvas, rect.width, rect.height);
    onResize(dpr);
    canvas.requestPaint?.();
  });
  ro.observe(wrap);
  const rect = wrap.getBoundingClientRect();
  const dpr = setupCanvasBackingStore(canvas, rect.width, rect.height);
  onResize(dpr);
  return () => ro.disconnect();
}
