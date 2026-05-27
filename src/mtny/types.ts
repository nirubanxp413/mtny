export const SLIDE_W = 1920;
export const SLIDE_H = 1080;

export type ObjectKind =
  | "text"
  | "table"
  | "shape"
  | "stack"
  | "grid"
  | "svg"
  | "chart"
  | "embed";

export type EmbedKind = "p5" | "three";

export type StackFlow = "row" | "column";

export type BaseObject = {
  id: string;
  kind: ObjectKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
};

export type TextObject = BaseObject & {
  kind: "text";
  html: string;
};

export type TableObject = BaseObject & {
  kind: "table";
  rows: number;
  cols: number;
  columnWidths: number[];
  rowHeights: number[];
  cells: string[];
};

export type ShapeObject = BaseObject & {
  kind: "shape";
  shape: "rect" | "ellipse" | "rounded";
  fill: string;
  stroke: string;
  strokeWidth: number;
  labelHtml: string;
};

export type StackObject = BaseObject & {
  kind: "stack";
  flow: StackFlow;
  gap: number;
  padding: number;
  align: "start" | "center" | "end" | "stretch";
  justify: "start" | "center" | "end" | "space-between";
  childHtml: string[];
};

export type GridObject = BaseObject & {
  kind: "grid";
  columns: number;
  gap: number;
  padding: number;
  childHtml: string[];
};

export type SvgObject = BaseObject & {
  kind: "svg";
  markup: string;
};

export type ChartObject = BaseObject & {
  kind: "chart";
  title: string;
  labels: string[];
  values: number[];
  color: string;
};

export type EmbedObject = BaseObject & {
  kind: "embed";
  embed: EmbedKind;
};

export type MtnyObject =
  | TextObject
  | TableObject
  | ShapeObject
  | StackObject
  | GridObject
  | SvgObject
  | ChartObject
  | EmbedObject;

export function newId(): string {
  return crypto.randomUUID();
}

export function supportsHtmlInCanvas(): boolean {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  return typeof ctx?.drawElementImage === "function";
}
