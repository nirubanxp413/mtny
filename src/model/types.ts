/** Slide document v2 — structured for layout engine, themes, and AI patches. */

export const SLIDE_W = 1280;
export const SLIDE_H = 720;
export const SCHEMA_VERSION = 2 as const;

export type Rect = { x: number; y: number; width: number; height: number };

export type TextSpan = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
};

export type RichBlock =
  | {
      type: "paragraph";
      spans: TextSpan[];
      align?: "left" | "center" | "right";
    }
  | { type: "bullet"; spans: TextSpan[] }
  | { type: "numbered"; spans: TextSpan[] };

export type RichTextDoc = { blocks: RichBlock[] };

export type FlexLayoutSpec = {
  mode: "flex";
  direction: "row" | "column";
  gap: number;
  justify: "start" | "center" | "end" | "space-between" | "space-around";
  align: "start" | "center" | "end" | "stretch";
  padding: number;
  wrap: boolean;
};

export type GridLayoutSpec = {
  mode: "grid";
  columns: number;
  gap: number;
  padding: number;
  /** When set, row height is fixed; otherwise max child height per row. */
  rowHeight?: number;
};

export type LayoutSpec = FlexLayoutSpec | GridLayoutSpec;

export type ChartKind = "bar" | "line";

export type ChartDataRow = { label: string; value: number };

type NodeBase = {
  id: string;
  parentId: string;
  /** Set by the layout engine each run; authoring may omit. */
  frame?: Rect;
  /**
   * When set, this node is excluded from parent flex/grid placement and stays
   * at this rect (slide coordinates). Used for user drag / manual positioning.
   */
  pinnedFrame?: Rect;
};

export type LayoutNode = NodeBase & {
  kind: "layout";
  layout: LayoutSpec;
  childIds: string[];
  /** Explicit frame on slide (root must fill slide). */
  x: number;
  y: number;
  width: number;
  height: number;
};

export type TextNode = NodeBase & {
  kind: "text";
  styleRef: string;
  content: RichTextDoc;
  /** Minimum box; layout may grow height for text. */
  width: number;
  height: number;
};

export type TableNode = NodeBase & {
  kind: "table";
  rows: number;
  cols: number;
  columnWidths: number[];
  rowHeights: number[];
  cells: string[];
};

export type ShapeKind = "rect" | "ellipse" | "triangle" | "star" | "arrow";

export type ShapeNode = NodeBase & {
  kind: "shape";
  shape: ShapeKind;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
};

export type ChartNode = NodeBase & {
  kind: "chart";
  chartType: ChartKind;
  data: ChartDataRow[];
  /** Inner padding for the D3 plot area. */
  padding: number;
  width: number;
  height: number;
};

export type SlideNode =
  | LayoutNode
  | TextNode
  | TableNode
  | ShapeNode
  | ChartNode;

export type Slide = {
  id: string;
  title: string;
  rootId: string;
  nodes: Record<string, SlideNode>;
};

export type PresentationMeta = {
  title: string;
  updatedAt: string;
};

/** Tenant-specific overrides for named styles (e.g. text.h1 font size). */
export type TenantStyleOverrides = {
  namedStyles?: Record<string, Partial<TextStyleResolved>>;
};

export type DocumentModel = {
  schemaVersion: typeof SCHEMA_VERSION;
  presentation: PresentationMeta;
  /** Reserved for future Supabase theme row id. */
  themeRef: string;
  tenantId: string;
  tenantStyleOverrides: TenantStyleOverrides;
  slides: Slide[];
};

/** Resolved typography for rendering / measurement. */
export type TextStyleResolved = {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  color: string;
};

export type Patch =
  | { op: "setPresentation"; title?: string; updatedAt?: string }
  | {
      op: "setSlideTitle";
      slideId: string;
      title: string;
    }
  | {
      op: "setNode";
      slideId: string;
      nodeId: string;
      /** Shallow merge for known fields; use replaceNode for wholesale replace. */
      patch: Partial<SlideNode> & { kind?: SlideNode["kind"] };
    }
  | { op: "replaceNode"; slideId: string; node: SlideNode }
  | {
      op: "addNode";
      slideId: string;
      parentId: string;
      index: number;
      node: SlideNode;
    }
  | { op: "removeNode"; slideId: string; nodeId: string }
  | {
      op: "moveNode";
      slideId: string;
      nodeId: string;
      newParentId: string;
      index: number;
    };

export function newId(): string {
  return crypto.randomUUID();
}
