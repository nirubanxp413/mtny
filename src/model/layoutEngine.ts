import { estimateTextHeight } from "./richTextMeasure";
import { resolveTextStyle } from "./theme";
import type {
  DocumentModel,
  LayoutNode,
  LayoutSpec,
  Rect,
  Slide,
  SlideNode,
  TableNode,
  TenantStyleOverrides,
} from "./types";
import { SLIDE_W, SLIDE_H } from "./types";

function sumWidths(n: TableNode): number {
  return n.columnWidths.reduce((a, b) => a + b, 0);
}

function sumHeights(n: TableNode): number {
  return n.rowHeights.reduce((a, b) => a + b, 0);
}

/** Resolved frame for a pinned node (dimensions follow model, not stored pin size). */
export function frameForPinnedNode(node: Exclude<SlideNode, LayoutNode>): Rect {
  const pf = node.pinnedFrame!;
  switch (node.kind) {
    case "text":
      return { x: pf.x, y: pf.y, width: node.width, height: node.height };
    case "table":
      return {
        x: pf.x,
        y: pf.y,
        width: sumWidths(node),
        height: sumHeights(node),
      };
    case "shape":
    case "chart":
      return { x: pf.x, y: pf.y, width: node.width, height: node.height };
  }
}

type Size = { w: number; h: number };

function getNode(
  slide: Slide,
  id: string,
): SlideNode | undefined {
  return slide.nodes[id];
}

function intrinsicSize(
  node: SlideNode,
  tenant: TenantStyleOverrides,
): Size {
  switch (node.kind) {
    case "text": {
      const style = resolveTextStyle(node.styleRef, tenant);
      const h = estimateTextHeight(node.content, node.width, style);
      return { w: node.width, h: Math.max(node.height, h) };
    }
    case "table": {
      const w = node.columnWidths.reduce((a, b) => a + b, 0);
      const h = node.rowHeights.reduce((a, b) => a + b, 0);
      return { w, h };
    }
    case "shape":
      return { w: node.width, h: node.height };
    case "chart":
      return { w: node.width, h: node.height };
    case "layout":
      return { w: node.width, h: node.height };
    default: {
      const _ex: never = node;
      return _ex;
    }
  }
}

function justifyOffset(
  justify: "start" | "center" | "end" | "space-between" | "space-around",
  free: number,
  n: number,
): { start: number; gap: number } {
  if (n <= 0) return { start: 0, gap: 0 };
  if (justify === "start") return { start: 0, gap: 0 };
  if (justify === "end") return { start: free, gap: 0 };
  if (justify === "center") return { start: free / 2, gap: 0 };
  if (justify === "space-between" && n > 1) {
    return { start: 0, gap: free / (n - 1) };
  }
  if (justify === "space-around") {
    const gap = free / Math.max(1, n);
    return { start: gap / 2, gap };
  }
  return { start: free / 2, gap: 0 };
}

function alignShift(
  align: "start" | "center" | "end" | "stretch",
  free: number,
): number {
  if (align === "start" || align === "stretch") return 0;
  if (align === "center") return free / 2;
  return free;
}

function layoutFlex(
  spec: Extract<LayoutSpec, { mode: "flex" }>,
  innerW: number,
  innerH: number,
  children: SlideNode[],
  sizes: Size[],
): Map<string, { x: number; y: number; w: number; h: number }> {
  const out = new Map<
    string,
    { x: number; y: number; w: number; h: number }
  >();
  const { direction, gap, justify, align, wrap } = spec;

  if (direction === "row") {
    if (!wrap) {
      const totalW =
        sizes.reduce((s, z) => s + z.w, 0) + gap * Math.max(0, children.length - 1);
      const freeW = innerW - totalW;
      const { start: j0, gap: jgap } = justifyOffset(justify, freeW, children.length);
      let x = j0;
      const maxH = Math.max(...sizes.map((s) => s.h), 0);
      const rowH = align === "stretch" ? innerH : maxH;
      for (let i = 0; i < children.length; i++) {
        const ch = children[i]!;
        const sz = sizes[i]!;
        const cy = alignShift(align, rowH - sz.h);
        const fw = align === "stretch" ? sz.w : sz.w;
        const fh = align === "stretch" ? rowH : sz.h;
        out.set(ch.id, { x, y: cy, w: fw, h: fh });
        x += sz.w + gap + jgap;
      }
      return out;
    }
    // Wrap: pack rows
    let y = 0;
    let row: { ch: SlideNode; sz: Size }[] = [];

    const flush = () => {
      if (row.length === 0) return;
      const totalW =
        row.reduce((s, r) => s + r.sz.w, 0) +
        gap * Math.max(0, row.length - 1);
      const freeW = innerW - totalW;
      const { start: j0, gap: jgap } = justifyOffset(justify, freeW, row.length);
      let xx = j0;
      const rh = Math.max(...row.map((r) => r.sz.h));
      for (let i = 0; i < row.length; i++) {
        const { ch, sz } = row[i]!;
        const cy = y + alignShift(align, rh - sz.h);
        const fh = align === "stretch" ? rh : sz.h;
        out.set(ch.id, { x: xx, y: cy, w: sz.w, h: fh });
        xx += sz.w + gap + jgap;
      }
      y += rh + gap;
      row = [];
    };

    for (let i = 0; i < children.length; i++) {
      const ch = children[i]!;
      const sz = sizes[i]!;
      const rowW =
        row.reduce((s, r) => s + r.sz.w, 0) +
        gap * Math.max(0, row.length - 1);
      if (row.length > 0 && rowW + gap + sz.w > innerW + 0.5) {
        flush();
      }
      row.push({ ch, sz });
    }
    flush();
    return out;
  }

  // column
  const totalH =
    sizes.reduce((s, z) => s + z.h, 0) + gap * Math.max(0, children.length - 1);
  const freeH = innerH - totalH;
  const { start: j0, gap: jgap } = justifyOffset(justify, freeH, children.length);
  let y = j0;
  const maxW = Math.max(...sizes.map((s) => s.w), 0);
  const colW = align === "stretch" ? innerW : maxW;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i]!;
    const sz = sizes[i]!;
    const cx = alignShift(align, colW - sz.w);
    const fw = align === "stretch" ? colW : sz.w;
    const fh = align === "stretch" ? sz.h : sz.h;
    out.set(ch.id, { x: cx, y, w: fw, h: fh });
    y += sz.h + gap + jgap;
  }
  return out;
}

function layoutGrid(
  spec: Extract<LayoutSpec, { mode: "grid" }>,
  innerW: number,
  _innerH: number,
  children: SlideNode[],
  sizes: Size[],
): Map<string, { x: number; y: number; w: number; h: number }> {
  const out = new Map<
    string,
    { x: number; y: number; w: number; h: number }
  >();
  const { columns, gap, rowHeight } = spec;
  const cols = Math.max(1, columns);
  const cellW = (innerW - gap * (cols - 1)) / cols;
  let idx = 0;
  let row = 0;
  while (idx < children.length) {
    const rowItems: { ch: SlideNode; sz: Size }[] = [];
    for (let c = 0; c < cols && idx < children.length; c++, idx++) {
      rowItems.push({ ch: children[idx]!, sz: sizes[idx]! });
    }
    const rh =
      rowHeight ??
      Math.max(...rowItems.map((r) => r.sz.h), 24);
    let x = 0;
    for (const { ch } of rowItems) {
      out.set(ch.id, {
        x,
        y: row * (rh + gap),
        w: cellW,
        h: rh,
      });
      x += cellW + gap;
    }
    row++;
  }
  return out;
}

export function layoutSlide(
  slide: Slide,
  doc: DocumentModel,
): Slide {
  const tenant = doc.tenantStyleOverrides;
  const root = getNode(slide, slide.rootId);
  if (!root || root.kind !== "layout") {
    return slide;
  }

  const nextNodes = { ...slide.nodes };

  function place(
    layoutId: string,
    originX: number,
    originY: number,
    boxW: number,
    boxH: number,
  ): void {
    const node = nextNodes[layoutId];
    if (!node || node.kind !== "layout") return;

    const spec = node.layout;
    const pad = "padding" in spec ? spec.padding : 0;
    const innerW = Math.max(0, boxW - 2 * pad);
    const innerH = Math.max(0, boxH - 2 * pad);

    const children = node.childIds
      .map((id) => nextNodes[id])
      .filter(Boolean) as SlideNode[];

    const flexChildren = children.filter((ch) => !ch.pinnedFrame);
    const sizes = flexChildren.map((ch) => intrinsicSize(ch, tenant));

    let rel: Map<string, { x: number; y: number; w: number; h: number }>;
    if (spec.mode === "flex") {
      rel = layoutFlex(spec, innerW, innerH, flexChildren, sizes);
    } else {
      rel = layoutGrid(spec, innerW, innerH, flexChildren, sizes);
    }

    for (const ch of children) {
      if (ch.pinnedFrame) {
        const fr =
          ch.kind === "layout"
            ? {
                x: ch.x,
                y: ch.y,
                width: ch.width,
                height: ch.height,
              }
            : frameForPinnedNode(ch);
        const updated = { ...ch, frame: fr } as SlideNode;
        nextNodes[ch.id] = updated;
        if (ch.kind === "layout") {
          place(ch.id, fr.x, fr.y, fr.width, fr.height);
        }
        continue;
      }
      const r = rel.get(ch.id);
      if (!r) continue;
      const fx = originX + pad + r.x;
      const fy = originY + pad + r.y;
      const fr = { x: fx, y: fy, width: r.w, height: r.h };
      const updated = { ...ch, frame: fr } as SlideNode;
      nextNodes[ch.id] = updated;

      if (ch.kind === "layout") {
        place(ch.id, fx, fy, r.w, r.h);
      }
    }

    nextNodes[layoutId] = {
      ...node,
      frame: { x: originX, y: originY, width: boxW, height: boxH },
    };
  }

  place(root.id, root.x, root.y, root.width, root.height);
  return { ...slide, nodes: nextNodes };
}

export function layoutDocument(doc: DocumentModel): DocumentModel {
  return {
    ...doc,
    slides: doc.slides.map((s) => layoutSlide(s, doc)),
  };
}

/** Ensure root layout fills the slide (authoring convenience). */
export function ensureRootFrame(slide: Slide): Slide {
  const root = slide.nodes[slide.rootId];
  if (!root || root.kind !== "layout") return slide;
  const nextRoot: LayoutNode = {
    ...root,
    x: 0,
    y: 0,
    width: SLIDE_W,
    height: SLIDE_H,
    frame: { x: 0, y: 0, width: SLIDE_W, height: SLIDE_H },
  };
  return {
    ...slide,
    nodes: { ...slide.nodes, [root.id]: nextRoot },
  };
}
