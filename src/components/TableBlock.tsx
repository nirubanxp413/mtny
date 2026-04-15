import { useCallback, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { Group, Rect } from "react-konva";
import { Html } from "react-konva-utils";
import type { TableNode } from "../model/types";
import type { Rect as GeomRect } from "../model/types";
import { SLIDE_H, SLIDE_W } from "../model/types";

const MIN_COL = 48;
const MIN_ROW = 24;

type Props = {
  item: TableNode;
  frame: GeomRect;
  selected: boolean;
  editing: boolean;
  stageScale: number;
  onSelect: () => void;
  onChangeCells: (cells: string[]) => void;
  onUpdateGeometry: (patch: {
    columnWidths?: number[];
    rowHeights?: number[];
  }) => void;
  onDragEnd: (x: number, y: number) => void;
};

function sum(a: number[]): number {
  return a.reduce((x, y) => x + y, 0);
}

function colLineLeft(columnWidths: number[], i: number): number {
  let s = 0;
  for (let k = 0; k <= i; k++) s += columnWidths[k]!;
  return s;
}

function rowLineTop(rowHeights: number[], i: number): number {
  let s = 0;
  for (let k = 0; k <= i; k++) s += rowHeights[k]!;
  return s;
}

function scaleArrayToTotal(
  values: number[],
  targetTotal: number,
  minUnit: number,
): number[] {
  const n = values.length;
  const floor = n * minUnit;
  const t = Math.max(targetTotal, floor);
  const cur = sum(values);
  if (cur < 1) return Array.from({ length: n }, () => t / n);
  let next = values.map((w) => (w / cur) * t);
  next = next.map((w) => Math.max(minUnit, w));
  let s = sum(next);
  if (s > t) {
    let over = s - t;
    for (let i = n - 1; i >= 0 && over > 0; i--) {
      const take = Math.min(over, next[i]! - minUnit);
      next[i]! -= take;
      over -= take;
    }
  } else if (s < t) {
    next[n - 1]! += t - s;
  }
  return next;
}

export function TableBlock({
  item,
  frame,
  selected,
  editing,
  stageScale,
  onSelect,
  onChangeCells,
  onUpdateGeometry,
  onDragEnd,
}: Props) {
  const columnWidths = item.columnWidths;
  const rowHeights = item.rowHeights;
  const tableW = sum(columnWidths);
  const tableH = sum(rowHeights);
  const tbodyRef = useRef<HTMLTableSectionElement>(null);

  const scale = stageScale > 0 ? stageScale : 1;

  const handleDragEnd = useCallback(
    (e: { target: { x: () => number; y: () => number } }) => {
      onDragEnd(e.target.x(), e.target.y());
    },
    [onDragEnd],
  );

  const dragBound = useCallback(
    (pos: { x: number; y: number }) => {
      const maxX = Math.max(0, SLIDE_W - tableW);
      const maxY = Math.max(0, SLIDE_H - tableH);
      return {
        x: Math.min(Math.max(0, pos.x), maxX),
        y: Math.min(Math.max(0, pos.y), maxY),
      };
    },
    [tableH, tableW],
  );

  const flushCellsFromDom = useCallback(() => {
    const tbody = tbodyRef.current;
    if (!tbody) return;
    const next: string[] = [];
    const rows = tbody.querySelectorAll("tr");
    rows.forEach((tr) => {
      tr.querySelectorAll("td").forEach((td) => {
        next.push(td.textContent ?? "");
      });
    });
    if (next.length === item.rows * item.cols) {
      onChangeCells(next);
    }
  }, [item.cols, item.rows, onChangeCells]);

  const startDrag = useCallback(
    (
      e: ReactMouseEvent,
      onDelta: (dxLogical: number, dyLogical: number) => void,
    ) => {
      e.preventDefault();
      e.stopPropagation();
      const x0 = e.clientX;
      const y0 = e.clientY;
      const onMove = (ev: MouseEvent) => {
        const dx = (ev.clientX - x0) / scale;
        const dy = (ev.clientY - y0) / scale;
        onDelta(dx, dy);
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [scale],
  );

  const onResizeTableWidth = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      const startTotal = tableW;
      const startWidths = [...columnWidths];
      startDrag(e, (dx, _dy) => {
        const target = startTotal + dx;
        onUpdateGeometry({
          columnWidths: scaleArrayToTotal(startWidths, target, MIN_COL),
        });
      });
    },
    [columnWidths, onUpdateGeometry, startDrag, tableW],
  );

  const onResizeTableHeight = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      const startTotal = tableH;
      const startHeights = [...rowHeights];
      startDrag(e, (_dx, dy) => {
        const target = startTotal + dy;
        onUpdateGeometry({
          rowHeights: scaleArrayToTotal(startHeights, target, MIN_ROW),
        });
      });
    },
    [onUpdateGeometry, rowHeights, startDrag, tableH],
  );

  const onResizeColBoundary = useCallback(
    (boundaryIdx: number, e: ReactMouseEvent<HTMLDivElement>) => {
      const base = [...columnWidths];
      const startA = base[boundaryIdx]!;
      const startB = base[boundaryIdx + 1]!;
      startDrag(e, (dx, _dy) => {
        const na = startA + dx;
        const nb = startB - dx;
        if (na >= MIN_COL && nb >= MIN_COL) {
          const next = [...base];
          next[boundaryIdx] = na;
          next[boundaryIdx + 1] = nb;
          onUpdateGeometry({ columnWidths: next });
        }
      });
    },
    [columnWidths, onUpdateGeometry, startDrag],
  );

  const onResizeRowBoundary = useCallback(
    (boundaryIdx: number, e: ReactMouseEvent<HTMLDivElement>) => {
      const base = [...rowHeights];
      const startA = base[boundaryIdx]!;
      const startB = base[boundaryIdx + 1]!;
      startDrag(e, (_dx, dy) => {
        const na = startA + dy;
        const nb = startB - dy;
        if (na >= MIN_ROW && nb >= MIN_ROW) {
          const next = [...base];
          next[boundaryIdx] = na;
          next[boundaryIdx + 1] = nb;
          onUpdateGeometry({ rowHeights: next });
        }
      });
    },
    [onUpdateGeometry, rowHeights, startDrag],
  );

  return (
    <Group
      x={frame.x}
      y={frame.y}
      draggable={!editing}
      dragBoundFunc={dragBound}
      onDragEnd={handleDragEnd}
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
    >
      <Rect
        width={tableW + 2}
        height={tableH + 2}
        x={-1}
        y={-1}
        fill="transparent"
        stroke={selected || editing ? "#2563eb" : "transparent"}
        strokeWidth={2}
      />
      <Html
        groupProps={{ listening: false }}
        divProps={{
          style: {
            pointerEvents: editing ? "auto" : "none",
          },
        }}
      >
        <div
          className="table-html-root"
          style={{
            width: tableW,
            minHeight: tableH,
            position: "relative",
          }}
        >
          <table className="slide-table" style={{ width: tableW }}>
            <tbody ref={tbodyRef}>
              {Array.from({ length: item.rows }, (_, r) => (
                <tr key={r} style={{ height: rowHeights[r] }}>
                  {Array.from({ length: item.cols }, (_, c) => {
                    const idx = r * item.cols + c;
                    const val = item.cells[idx] ?? "";
                    return (
                      <td
                        key={c}
                        contentEditable={editing}
                        suppressContentEditableWarning
                        style={{
                          width: columnWidths[c],
                          height: rowHeights[r],
                          minWidth: MIN_COL,
                          minHeight: MIN_ROW,
                          pointerEvents: editing ? "auto" : "none",
                        }}
                        onMouseDown={(ev) => editing && ev.stopPropagation()}
                        onBlur={editing ? flushCellsFromDom : undefined}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {selected ? (
            <div className="table-resize-layer" aria-hidden>
              {item.cols > 1
                ? Array.from({ length: item.cols - 1 }, (_, bi) => (
                    <div
                      key={`c${bi}`}
                      className="table-resize-col"
                      style={{ left: colLineLeft(columnWidths, bi) - 4 }}
                      onMouseDown={(e) => onResizeColBoundary(bi, e)}
                    />
                  ))
                : null}
              {item.rows > 1
                ? Array.from({ length: item.rows - 1 }, (_, bi) => (
                    <div
                      key={`r${bi}`}
                      className="table-resize-row"
                      style={{ top: rowLineTop(rowHeights, bi) - 4 }}
                      onMouseDown={(e) => onResizeRowBoundary(bi, e)}
                    />
                  ))
                : null}
              <div
                className="table-resize-edge table-resize-edge--east"
                onMouseDown={onResizeTableWidth}
              />
              <div
                className="table-resize-edge table-resize-edge--south"
                onMouseDown={onResizeTableHeight}
              />
            </div>
          ) : null}
        </div>
      </Html>
    </Group>
  );
}
