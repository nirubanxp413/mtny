/** Chromium experimental HTML-in-Canvas (flag: canvas-draw-element). */
interface HTMLCanvasElement {
  layoutsubtree?: boolean;
  onpaint?: ((this: HTMLCanvasElement, ev: Event) => void) | null;
  requestPaint?: () => void;
}

interface CanvasRenderingContext2D {
  drawElementImage?(element: Element, x: number, y: number): DOMMatrix;
}

