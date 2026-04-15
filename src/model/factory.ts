import type {
  ChartNode,
  DocumentModel,
  LayoutNode,
  RichTextDoc,
  ShapeNode,
  Slide,
  TableNode,
  TextNode,
} from "./types";
import { SCHEMA_VERSION, SLIDE_H, SLIDE_W, newId } from "./types";

const defaultRich: RichTextDoc = {
  blocks: [
    {
      type: "paragraph",
      spans: [
        {
          text: "Click to edit. Use the toolbar for bold, lists, and more.",
        },
      ],
    },
  ],
};

export function createTextNode(parentId: string, styleRef = "text.body"): TextNode {
  return {
    kind: "text",
    id: newId(),
    parentId,
    styleRef,
    content: defaultRich,
    width: 560,
    height: 120,
  };
}

export function createTableNode(parentId: string): TableNode {
  const rows = 3;
  const cols = 4;
  const cw = 120;
  const ch = 36;
  return {
    kind: "table",
    id: newId(),
    parentId,
    rows,
    cols,
    columnWidths: Array.from({ length: cols }, () => cw),
    rowHeights: Array.from({ length: rows }, () => ch),
    cells: Array.from({ length: rows * cols }, (_, i) => `Cell ${i + 1}`),
  };
}

export function createShapeNode(
  parentId: string,
  shape: ShapeNode["shape"],
): ShapeNode {
  return {
    kind: "shape",
    id: newId(),
    parentId,
    shape,
    width: 140,
    height: 100,
    fill: "#93c5fd",
    stroke: "#1d4ed8",
    strokeWidth: 2,
  };
}

export function createChartNode(parentId: string): ChartNode {
  return {
    kind: "chart",
    id: newId(),
    parentId,
    chartType: "bar",
    data: [
      { label: "A", value: 12 },
      { label: "B", value: 19 },
      { label: "C", value: 8 },
    ],
    padding: 24,
    width: 480,
    height: 220,
  };
}

function rootLayout(childIds: string[]): LayoutNode {
  const id = newId();
  return {
    kind: "layout",
    id,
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
}

export function createSlideWithDemoContent(): Slide {
  const r = rootLayout([]);
  const rootId = r.id;
  const t = createTextNode(rootId, "text.h1");
  t.content = {
    blocks: [
      {
        type: "paragraph",
        spans: [{ text: "Title" }],
      },
    ],
  };
  t.width = 800;
  t.height = 56;
  const t2 = createTextNode(rootId, "text.body");
  const tb = createTableNode(rootId);
  const sh = createShapeNode(rootId, "rect");
  const ch = createChartNode(rootId);
  r.childIds = [t.id, t2.id, tb.id, sh.id, ch.id];
  const nodes: Slide["nodes"] = {
    [r.id]: r,
    [t.id]: t,
    [t2.id]: t2,
    [tb.id]: tb,
    [sh.id]: sh,
    [ch.id]: ch,
  };
  return {
    id: newId(),
    title: "Slide",
    rootId,
    nodes,
  };
}

export function createEmptySlide(): Slide {
  const r = rootLayout([]);
  const rootId = r.id;
  const t = createTextNode(rootId, "text.body");
  r.childIds = [t.id];
  return {
    id: newId(),
    title: "Slide",
    rootId,
    nodes: { [r.id]: r, [t.id]: t },
  };
}

export function createInitialDocument(): DocumentModel {
  return {
    schemaVersion: SCHEMA_VERSION,
    presentation: {
      title: "Konva slide editor",
      updatedAt: new Date().toISOString(),
    },
    themeRef: "default",
    tenantId: "local",
    tenantStyleOverrides: {
      namedStyles: {
        "text.h1": {
          fontSize: 40,
        },
      },
    },
    slides: [createSlideWithDemoContent()],
  };
}
