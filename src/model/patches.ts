import type { DocumentModel, Patch, Slide, SlideNode } from "./types";
import { newId } from "./types";

function findSlide(doc: DocumentModel, slideId: string): Slide | undefined {
  return doc.slides.find((s) => s.id === slideId);
}

function cloneSlide(slide: Slide): Slide {
  return JSON.parse(JSON.stringify(slide)) as Slide;
}

function removeFromParent(
  nodes: Record<string, SlideNode>,
  parentId: string,
  nodeId: string,
): void {
  const p = nodes[parentId];
  if (!p || p.kind !== "layout") return;
  p.childIds = p.childIds.filter((id) => id !== nodeId);
}

function insertIntoParent(
  nodes: Record<string, SlideNode>,
  parentId: string,
  index: number,
  nodeId: string,
): void {
  const p = nodes[parentId];
  if (!p || p.kind !== "layout") return;
  const next = [...p.childIds];
  const i = Math.max(0, Math.min(index, next.length));
  next.splice(i, 0, nodeId);
  p.childIds = next;
}

export function applyPatches(doc: DocumentModel, patches: Patch[]): DocumentModel {
  let next: DocumentModel = JSON.parse(JSON.stringify(doc)) as DocumentModel;

  for (const p of patches) {
    if (p.op === "setPresentation") {
      next = {
        ...next,
        presentation: {
          ...next.presentation,
          ...(p.title !== undefined ? { title: p.title } : {}),
          ...(p.updatedAt !== undefined ? { updatedAt: p.updatedAt } : {}),
        },
      };
      continue;
    }

    if (p.op === "setSlideTitle") {
      next = {
        ...next,
        slides: next.slides.map((s) =>
          s.id === p.slideId ? { ...s, title: p.title } : s,
        ),
      };
      continue;
    }

    if (p.op === "setNode") {
      const slide = findSlide(next, p.slideId);
      if (!slide) continue;
      const cur = slide.nodes[p.nodeId];
      if (!cur) continue;
      const nodes = { ...slide.nodes };
      nodes[p.nodeId] = { ...cur, ...p.patch } as SlideNode;
      next = {
        ...next,
        slides: next.slides.map((s) =>
          s.id === p.slideId ? { ...s, nodes } : s,
        ),
      };
      continue;
    }

    if (p.op === "replaceNode") {
      const slide = findSlide(next, p.slideId);
      if (!slide) continue;
      const nodes = { ...slide.nodes, [p.node.id]: p.node };
      next = {
        ...next,
        slides: next.slides.map((s) =>
          s.id === p.slideId ? { ...s, nodes } : s,
        ),
      };
      continue;
    }

    if (p.op === "addNode") {
      const slide = findSlide(next, p.slideId);
      if (!slide) continue;
      const nodes = { ...slide.nodes, [p.node.id]: p.node };
      insertIntoParent(nodes, p.parentId, p.index, p.node.id);
      next = {
        ...next,
        slides: next.slides.map((s) =>
          s.id === p.slideId ? { ...s, nodes } : s,
        ),
      };
      continue;
    }

    if (p.op === "removeNode") {
      const slide = findSlide(next, p.slideId);
      if (!slide) continue;
      const target = slide.nodes[p.nodeId];
      if (!target) continue;
      const nodes = { ...slide.nodes };
      delete nodes[p.nodeId];
      for (const n of Object.values(nodes)) {
        if (n.kind === "layout" && n.childIds.includes(p.nodeId)) {
          removeFromParent(nodes, n.id, p.nodeId);
        }
      }
      if (target.parentId) {
        removeFromParent(nodes, target.parentId, p.nodeId);
      }
      next = {
        ...next,
        slides: next.slides.map((s) =>
          s.id === p.slideId ? { ...s, nodes } : s,
        ),
      };
      continue;
    }

    if (p.op === "moveNode") {
      const slide = findSlide(next, p.slideId);
      if (!slide) continue;
      const target = slide.nodes[p.nodeId];
      if (!target) continue;
      const nodes = { ...slide.nodes };
      if (target.parentId) {
        removeFromParent(nodes, target.parentId, p.nodeId);
      }
      const moved = { ...target, parentId: p.newParentId } as SlideNode;
      nodes[p.nodeId] = moved;
      insertIntoParent(nodes, p.newParentId, p.index, p.nodeId);
      next = {
        ...next,
        slides: next.slides.map((s) =>
          s.id === p.slideId ? { ...s, nodes } : s,
        ),
      };
    }
  }

  return next;
}

export function duplicateNodeInSlide(
  doc: DocumentModel,
  slideId: string,
  nodeId: string,
): DocumentModel {
  const slide = findSlide(doc, slideId);
  if (!slide) return doc;
  const node = slide.nodes[nodeId];
  if (!node || node.kind === "layout") return doc;
  const parentId = node.parentId;
  if (!parentId) return doc;
  const parent = slide.nodes[parentId];
  if (!parent || parent.kind !== "layout") return doc;
  const idx = parent.childIds.indexOf(nodeId);
  if (idx < 0) return doc;

  const copy = JSON.parse(JSON.stringify(node)) as SlideNode;
  const newIdStr = newId();
  copy.id = newIdStr;
  copy.parentId = parentId;

  const nodes = { ...slide.nodes, [newIdStr]: copy };
  const p = { ...parent, childIds: [...parent.childIds] };
  p.childIds.splice(idx + 1, 0, newIdStr);
  nodes[parentId] = p;

  return {
    ...doc,
    slides: doc.slides.map((s) =>
      s.id === slideId ? { ...s, nodes } : s,
    ),
  };
}

export function duplicateSlide(doc: DocumentModel, slideId: string): DocumentModel {
  const idx = doc.slides.findIndex((s) => s.id === slideId);
  if (idx < 0) return doc;
  const copy = cloneSlide(doc.slides[idx]!);
  const idMap = new Map<string, string>();
  for (const k of Object.keys(copy.nodes)) {
    idMap.set(k, crypto.randomUUID());
  }
  const newSlideId = crypto.randomUUID();
  let newRootId = copy.rootId;
  const nodes: Record<string, SlideNode> = {};
  for (const [oldId, node] of Object.entries(copy.nodes)) {
    const nid = idMap.get(oldId)!;
    if (oldId === copy.rootId) newRootId = nid;
    let n: SlideNode = { ...node, id: nid } as SlideNode;
    if (n.kind === "layout") {
      n = {
        ...n,
        childIds: n.childIds.map((c) => idMap.get(c)!),
      };
    }
    if ("parentId" in n && n.parentId) {
      n = { ...n, parentId: idMap.get(n.parentId) ?? n.parentId } as SlideNode;
    }
    nodes[nid] = n;
  }
  const newSlide: Slide = {
    ...copy,
    id: newSlideId,
    rootId: newRootId,
    title: `${copy.title} (copy)`,
    nodes,
  };
  const slides = [...doc.slides];
  slides.splice(idx + 1, 0, newSlide);
  return { ...doc, slides };
}
