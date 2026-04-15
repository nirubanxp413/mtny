import type { Slide } from "./types";

/** Depth-first order of non-layout nodes (paint / hit order). */
export function collectRenderableNodeIds(slide: Slide): string[] {
  const out: string[] = [];

  function walk(layoutId: string): void {
    const L = slide.nodes[layoutId];
    if (!L || L.kind !== "layout") return;
    for (const id of L.childIds) {
      const n = slide.nodes[id];
      if (!n) continue;
      if (n.kind === "layout") walk(n.id);
      else out.push(id);
    }
  }

  walk(slide.rootId);
  return out;
}
