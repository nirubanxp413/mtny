import type {
  ChartObject,
  EmbedObject,
  MtnyObject,
  ShapeObject,
  StackObject,
  GridObject,
  SvgObject,
  TableObject,
  TextObject,
} from "./types";
import { newId } from "./types";

const defaultTextHtml =
  "<p>Rich text — select and edit. Resize the box for wrapping.</p>";

export function createText(partial?: Partial<TextObject>): TextObject {
  return {
    kind: "text",
    id: newId(),
    x: 120,
    y: 120,
    width: 480,
    height: 200,
    rotation: 0,
    zIndex: 1,
    html: defaultTextHtml,
    ...partial,
  };
}

export function createTable(partial?: Partial<TableObject>): TableObject {
  const rows = 3;
  const cols = 4;
  const cells = Array.from({ length: rows * cols }, (_, i) => `Cell ${i + 1}`);
  return {
    kind: "table",
    id: newId(),
    x: 120,
    y: 380,
    width: 0,
    height: 0,
    rotation: 0,
    zIndex: 2,
    rows,
    cols,
    columnWidths: Array.from({ length: cols }, () => 140),
    rowHeights: Array.from({ length: rows }, () => 44),
    cells,
    ...partial,
  };
}

export function createShape(partial?: Partial<ShapeObject>): ShapeObject {
  return {
    kind: "shape",
    id: newId(),
    x: 720,
    y: 160,
    width: 280,
    height: 180,
    rotation: 0,
    zIndex: 3,
    shape: "rounded",
    fill: "#bfdbfe",
    stroke: "#1d4ed8",
    strokeWidth: 2,
    labelHtml: "<p>Double-click to edit label</p>",
    ...partial,
  };
}

export function createStack(partial?: Partial<StackObject>): StackObject {
  return {
    kind: "stack",
    id: newId(),
    x: 1000,
    y: 420,
    width: 360,
    height: 320,
    rotation: 0,
    zIndex: 4,
    flow: "column",
    gap: 12,
    padding: 16,
    align: "stretch",
    justify: "start",
    childHtml: [
      "<p><strong>Stack item A</strong></p>",
      "<p>Stack item B — flow, gap, and padding are CSS flex.</p>",
      "<p>Stack item C</p>",
    ],
    ...partial,
  };
}

export function createGrid(partial?: Partial<GridObject>): GridObject {
  return {
    kind: "grid",
    id: newId(),
    x: 960,
    y: 420,
    width: 520,
    height: 360,
    rotation: 0,
    zIndex: 4,
    columns: 3,
    gap: 14,
    padding: 24,
    childHtml: [
      "<p><strong>1</strong></p>",
      "<p><strong>2</strong></p>",
      "<p><strong>3</strong></p>",
      "<p><strong>4</strong></p>",
      "<p><strong>5</strong></p>",
      "<p><strong>6</strong></p>",
    ],
    ...partial,
  };
}

export function createSvg(partial?: Partial<SvgObject>): SvgObject {
  return {
    kind: "svg",
    id: newId(),
    x: 1280,
    y: 120,
    width: 200,
    height: 200,
    rotation: 0,
    zIndex: 5,
    markup: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
      <circle cx="50" cy="50" r="42" fill="#22c55e"/>
      <text x="50" y="56" text-anchor="middle" fill="#fff" font-size="14" font-family="system-ui">SVG</text>
    </svg>`,
    ...partial,
  };
}

export function createChart(partial?: Partial<ChartObject>): ChartObject {
  return {
    kind: "chart",
    id: newId(),
    x: 1000,
    y: 120,
    width: 420,
    height: 260,
    rotation: 0,
    zIndex: 6,
    title: "Quarterly revenue",
    labels: ["Q1", "Q2", "Q3", "Q4"],
    values: [42, 58, 65, 72],
    color: "#6366f1",
    ...partial,
  };
}

export function createEmbed(
  embed: EmbedObject["embed"],
  partial?: Partial<EmbedObject>,
): EmbedObject {
  return {
    kind: "embed",
    id: newId(),
    x: 720,
    y: 420,
    width: 240,
    height: 240,
    rotation: 0,
    zIndex: 7,
    embed,
    ...partial,
  };
}

export function defaultScene(): MtnyObject[] {
  return [
    createText(),
    createTable(),
    createShape(),
    createStack(),
    createGrid(),
    createSvg(),
    createChart(),
    createEmbed("p5", { x: 1520, y: 420 }),
    createEmbed("three", { x: 1520, y: 700, width: 360, height: 300 }),
  ];
}
