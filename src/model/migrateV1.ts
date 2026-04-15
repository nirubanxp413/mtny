import type { LegacyDeckV1, SlideItem } from "./legacyV1";
import type {
  DocumentModel,
  LayoutNode,
  ShapeNode,
  Slide,
  SlideNode,
  TableNode,
  TextNode,
} from "./types";
import { SCHEMA_VERSION, SLIDE_H, SLIDE_W, newId } from "./types";
import { htmlToRichDoc } from "./richTextHtml";

function migrateItem(
  item: SlideItem,
  rootId: string,
): TextNode | TableNode | ShapeNode {
  const base = { parentId: rootId };
  if (item.kind === "text") {
    const n: TextNode = {
      ...base,
      kind: "text",
      id: newId(),
      styleRef: "text.body",
      content: htmlToRichDoc(item.html),
      width: item.width,
      height: item.height,
    };
    return n;
  }
  if (item.kind === "table") {
    const n: TableNode = {
      ...base,
      kind: "table",
      id: newId(),
      rows: item.rows,
      cols: item.cols,
      columnWidths: [...item.columnWidths],
      rowHeights: [...item.rowHeights],
      cells: [...item.cells],
    };
    return n;
  }
  const n: ShapeNode = {
    ...base,
    kind: "shape",
    id: newId(),
    shape: item.shape,
    width: item.width,
    height: item.height,
    fill: item.fill,
    stroke: item.stroke,
    strokeWidth: item.strokeWidth,
  };
  return n;
}

export function migrateLegacyV1ToV2(raw: LegacyDeckV1): DocumentModel {
  const rootId = newId();
  const slideId = newId();
  const children = raw.items.map((it) => migrateItem(it, rootId));
  const childIds = children.map((c) => c.id);
  const nodes: Record<string, SlideNode> = {};
  const root: LayoutNode = {
    kind: "layout",
    id: rootId,
    parentId: "",
    layout: {
      mode: "flex",
      direction: "column",
      gap: 24,
      justify: "start",
      align: "stretch",
      padding: 48,
      wrap: false,
    },
    childIds,
    x: 0,
    y: 0,
    width: SLIDE_W,
    height: SLIDE_H,
  };
  nodes[rootId] = root;
  for (const ch of children) {
    nodes[ch.id] = ch;
  }
  const slide: Slide = {
    id: slideId,
    title: "Slide 1",
    rootId,
    nodes,
  };
  return {
    schemaVersion: SCHEMA_VERSION,
    presentation: {
      title: "Untitled",
      updatedAt: new Date().toISOString(),
    },
    themeRef: "default",
    tenantId: "local",
    tenantStyleOverrides: {},
    slides: [slide],
  };
}
