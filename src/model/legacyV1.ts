/** v1 on-disk shape (pre-schema) for one-time migration. */

export type BaseItem = {
  id: string;
  x: number;
  y: number;
};

export type TextItem = BaseItem & {
  kind: "text";
  width: number;
  height: number;
  html: string;
};

export type TableItem = BaseItem & {
  kind: "table";
  rows: number;
  cols: number;
  columnWidths: number[];
  rowHeights: number[];
  cells: string[];
};

export type ShapeKind = "rect" | "ellipse" | "triangle" | "star" | "arrow";

export type ShapeItem = BaseItem & {
  kind: "shape";
  shape: ShapeKind;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
};

export type SlideItem = TextItem | TableItem | ShapeItem;

export type LegacyDeckV1 = {
  items: SlideItem[];
};
