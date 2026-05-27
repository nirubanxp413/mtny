import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
} from "react";
import type { MtnyObject } from "../types";
import {
  colLineLeft,
  rowLineTop,
  scaleArrayToTotal,
  sum,
} from "../tableUtils";
import { FormatBar } from "./FormatBar";
import { EmbedContent } from "./EmbedContent";

const MIN_COL = 48;
const MIN_ROW = 24;
const MIN_W = 80;
const MIN_H = 48;

type Props = {
  object: MtnyObject;
  selected: boolean;
  editing: boolean;
  onRootRef: (el: HTMLDivElement | null) => void;
  onSelect: () => void;
  onStartEdit: () => void;
  onPatch: (patch: Partial<MtnyObject>) => void;
  onNeedsPaint: () => void;
  onDrag: (dx: number, dy: number) => void;
  onDragEnd: () => void;
};

export function MtnyObjectNode({
  object: obj,
  selected,
  editing,
  onRootRef,
  onSelect,
  onStartEdit,
  onPatch,
  onNeedsPaint,
  onDrag,
  onDragEnd,
}: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useCallback(
    (el: HTMLDivElement | null) => {
      rootRef.current = el;
      onRootRef(el);
    },
    [onRootRef],
  );
  const tbodyRef = useRef<HTMLTableSectionElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const shapeLabelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    el.dataset.x = String(obj.x);
    el.dataset.y = String(obj.y);
    el.dataset.rotation = String(obj.rotation);
    onNeedsPaint();
  }, [obj.x, obj.y, obj.rotation, onNeedsPaint]);

  const startDrag = useCallback(
    (e: ReactMouseEvent) => {
      if (editing) return;
      e.preventDefault();
      e.stopPropagation();
      onSelect();
      const x0 = e.clientX;
      const y0 = e.clientY;
      const onMove = (ev: MouseEvent) => {
        onDrag(ev.clientX - x0, ev.clientY - y0);
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        onDragEnd();
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [editing, onDrag, onDragEnd, onSelect],
  );

  const startResize = useCallback(
    (e: ReactMouseEvent, mode: "box" | "table-w" | "table-h") => {
      e.preventDefault();
      e.stopPropagation();
      const x0 = e.clientX;
      const y0 = e.clientY;
      const startW = obj.width;
      const startH = obj.height;
      const onMove = (ev: MouseEvent) => {
        const dx = ev.clientX - x0;
        const dy = ev.clientY - y0;
        if (obj.kind === "table" && mode === "table-w") {
          const tableW = sum(obj.columnWidths);
          onPatch({
            columnWidths: scaleArrayToTotal(
              obj.columnWidths,
              tableW + dx,
              MIN_COL,
            ),
          } as Partial<MtnyObject>);
        } else if (obj.kind === "table" && mode === "table-h") {
          const tableH = sum(obj.rowHeights);
          onPatch({
            rowHeights: scaleArrayToTotal(obj.rowHeights, tableH + dy, MIN_ROW),
          } as Partial<MtnyObject>);
        } else {
          onPatch({
            width: Math.max(MIN_W, Math.round(startW + dx)),
            height: Math.max(MIN_H, Math.round(startH + dy)),
          } as Partial<MtnyObject>);
        }
        onNeedsPaint();
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [obj, onNeedsPaint, onPatch],
  );

  const startRotate = useCallback(
    (e: ReactMouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const startRot = obj.rotation;
      const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
      const onMove = (ev: MouseEvent) => {
        const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx);
        const deg =
          startRot + ((angle - startAngle) * 180) / Math.PI;
        onPatch({ rotation: Math.round(deg) } as Partial<MtnyObject>);
        onNeedsPaint();
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [obj.rotation, onNeedsPaint, onPatch],
  );

  const syncTextHtml = useCallback(() => {
    if (editorRef.current && obj.kind === "text") {
      onPatch({ html: editorRef.current.innerHTML } as Partial<MtnyObject>);
      onNeedsPaint();
    }
  }, [obj.kind, onNeedsPaint, onPatch]);

  const syncShapeLabel = useCallback(() => {
    if (shapeLabelRef.current && obj.kind === "shape") {
      onPatch({ labelHtml: shapeLabelRef.current.innerHTML } as Partial<MtnyObject>);
      onNeedsPaint();
    }
  }, [obj.kind, onNeedsPaint, onPatch]);

  const flushTableCells = useCallback(() => {
    if (obj.kind !== "table" || !tbodyRef.current) return;
    const next: string[] = [];
    tbodyRef.current.querySelectorAll("tr").forEach((tr) => {
      tr.querySelectorAll("td").forEach((td) => {
        next.push(td.textContent ?? "");
      });
    });
    if (next.length === obj.rows * obj.cols) {
      onPatch({ cells: next } as Partial<MtnyObject>);
      onNeedsPaint();
    }
  }, [obj, onNeedsPaint, onPatch]);

  useEffect(() => {
    if (editing && obj.kind === "text" && editorRef.current) {
      editorRef.current.innerHTML = obj.html;
      editorRef.current.focus();
    }
  }, [editing, obj]);

  useEffect(() => {
    if (editing && obj.kind === "shape" && shapeLabelRef.current) {
      shapeLabelRef.current.innerHTML = obj.labelHtml;
      shapeLabelRef.current.focus();
    }
  }, [editing, obj]);

  const tableW = obj.kind === "table" ? sum(obj.columnWidths) : 0;
  const tableH = obj.kind === "table" ? sum(obj.rowHeights) : 0;
  const outerW =
    obj.kind === "table" ? tableW : obj.width;
  const outerH =
    obj.kind === "table" ? tableH : obj.height;

  let content: React.ReactNode = null;

  if (obj.kind === "text") {
    content = (
      <div className="mtny-text-wrap" style={{ width: obj.width, height: obj.height }}>
        {editing ? <FormatBar /> : null}
        {editing ? (
          <div
            ref={editorRef}
            className="mtny-rich mtny-rich--edit"
            contentEditable
            suppressContentEditableWarning
            onInput={syncTextHtml}
            onBlur={syncTextHtml}
            onMouseDown={(e) => e.stopPropagation()}
          />
        ) : (
          <div
            className="mtny-rich"
            dangerouslySetInnerHTML={{ __html: obj.html }}
          />
        )}
      </div>
    );
  } else if (obj.kind === "table") {
    content = (
      <div className="mtny-table-root" style={{ width: tableW, minHeight: tableH }}>
        <table className="mtny-table" style={{ width: tableW }}>
          <tbody ref={tbodyRef}>
            {Array.from({ length: obj.rows }, (_, r) => (
              <tr key={r} style={{ height: obj.rowHeights[r] }}>
                {Array.from({ length: obj.cols }, (_, c) => {
                  const idx = r * obj.cols + c;
                  return (
                    <td
                      key={c}
                      contentEditable={editing}
                      suppressContentEditableWarning
                      style={{
                        width: obj.columnWidths[c],
                        height: obj.rowHeights[r],
                        minWidth: MIN_COL,
                        minHeight: MIN_ROW,
                      }}
                      onMouseDown={(ev) => editing && ev.stopPropagation()}
                      onBlur={editing ? flushTableCells : undefined}
                    >
                      {obj.cells[idx] ?? ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {selected ? (
          <div className="mtny-table-resize-layer" aria-hidden>
            {obj.cols > 1
              ? Array.from({ length: obj.cols - 1 }, (_, bi) => (
                  <div
                    key={`c${bi}`}
                    className="mtny-table-resize-col"
                    style={{ left: colLineLeft(obj.columnWidths, bi) - 4 }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      const base = [...obj.columnWidths];
                      const startA = base[bi]!;
                      const startB = base[bi + 1]!;
                      const x0 = e.clientX;
                      const onMove = (ev: MouseEvent) => {
                        const dx = ev.clientX - x0;
                        const na = startA + dx;
                        const nb = startB - dx;
                        if (na >= MIN_COL && nb >= MIN_COL) {
                          const next = [...base];
                          next[bi] = na;
                          next[bi + 1] = nb;
                          onPatch({ columnWidths: next } as Partial<MtnyObject>);
                          onNeedsPaint();
                        }
                      };
                      const onUp = () => {
                        window.removeEventListener("mousemove", onMove);
                        window.removeEventListener("mouseup", onUp);
                      };
                      window.addEventListener("mousemove", onMove);
                      window.addEventListener("mouseup", onUp);
                    }}
                  />
                ))
              : null}
            {obj.rows > 1
              ? Array.from({ length: obj.rows - 1 }, (_, bi) => (
                  <div
                    key={`r${bi}`}
                    className="mtny-table-resize-row"
                    style={{ top: rowLineTop(obj.rowHeights, bi) - 4 }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      const base = [...obj.rowHeights];
                      const startA = base[bi]!;
                      const startB = base[bi + 1]!;
                      const y0 = e.clientY;
                      const onMove = (ev: MouseEvent) => {
                        const dy = ev.clientY - y0;
                        const na = startA + dy;
                        const nb = startB - dy;
                        if (na >= MIN_ROW && nb >= MIN_ROW) {
                          const next = [...base];
                          next[bi] = na;
                          next[bi + 1] = nb;
                          onPatch({ rowHeights: next } as Partial<MtnyObject>);
                          onNeedsPaint();
                        }
                      };
                      const onUp = () => {
                        window.removeEventListener("mousemove", onMove);
                        window.removeEventListener("mouseup", onUp);
                      };
                      window.addEventListener("mousemove", onMove);
                      window.addEventListener("mouseup", onUp);
                    }}
                  />
                ))
              : null}
            <div
              className="mtny-table-resize-edge mtny-table-resize-edge--east"
              onMouseDown={(e) => startResize(e, "table-w")}
            />
            <div
              className="mtny-table-resize-edge mtny-table-resize-edge--south"
              onMouseDown={(e) => startResize(e, "table-h")}
            />
          </div>
        ) : null}
      </div>
    );
  } else if (obj.kind === "shape") {
    const radius = obj.shape === "rounded" ? 16 : obj.shape === "ellipse" ? "50%" : 0;
    content = (
      <div
        className="mtny-shape"
        style={{
          width: obj.width,
          height: obj.height,
          background: obj.fill,
          border: `${obj.strokeWidth}px solid ${obj.stroke}`,
          borderRadius: radius,
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onStartEdit();
        }}
      >
        {editing ? (
          <div
            ref={shapeLabelRef}
            className="mtny-shape-label mtny-rich mtny-rich--edit"
            contentEditable
            suppressContentEditableWarning
            onInput={syncShapeLabel}
            onBlur={syncShapeLabel}
            onMouseDown={(e) => e.stopPropagation()}
          />
        ) : (
          <div
            className="mtny-shape-label mtny-rich"
            dangerouslySetInnerHTML={{ __html: obj.labelHtml }}
          />
        )}
      </div>
    );
  } else if (obj.kind === "stack") {
    content = (
      <div
        className="mtny-layout mtny-stack"
        style={{
          width: obj.width,
          height: obj.height,
          padding: obj.padding,
          ["--mtny-gap" as string]: `${obj.gap}px`,
        }}
      >
        <span className="mtny-layout__pad-label">padding {obj.padding}px</span>
        <div
          className="mtny-stack__flow"
          style={{
            display: "flex",
            flexDirection: obj.flow,
            gap: obj.gap,
            alignItems: obj.align,
            justifyContent: obj.justify,
          }}
        >
          {obj.childHtml.map((html, i) => (
            <div
              key={i}
              className="mtny-stack-item"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ))}
        </div>
      </div>
    );
  } else if (obj.kind === "grid") {
    content = (
      <div
        className="mtny-layout mtny-grid"
        style={{
          width: obj.width,
          height: obj.height,
          padding: obj.padding,
          ["--mtny-gap" as string]: `${obj.gap}px`,
          ["--mtny-cols" as string]: String(obj.columns),
        }}
      >
        <span className="mtny-layout__pad-label">padding {obj.padding}px</span>
        <div
          className="mtny-grid__cells"
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${obj.columns}, minmax(0, 1fr))`,
            gap: obj.gap,
          }}
        >
          {obj.childHtml.map((html, i) => (
            <div
              key={i}
              className="mtny-grid-item"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ))}
        </div>
      </div>
    );
  } else if (obj.kind === "svg") {
    content = (
      <div
        className="mtny-svg-host"
        style={{ width: obj.width, height: obj.height }}
        dangerouslySetInnerHTML={{ __html: obj.markup }}
      />
    );
  } else if (obj.kind === "chart") {
    const max = Math.max(...obj.values, 1);
    content = (
      <div className="mtny-chart" style={{ width: obj.width, height: obj.height }}>
        <div className="mtny-chart__title">{obj.title}</div>
        <div className="mtny-chart__bars">
          {obj.labels.map((label, i) => (
            <div key={label} className="mtny-chart__col">
              <div
                className="mtny-chart__bar"
                style={{
                  height: `${(obj.values[i]! / max) * 100}%`,
                  background: obj.color,
                }}
              />
              <span className="mtny-chart__label">{label}</span>
              <span className="mtny-chart__val">{obj.values[i]}</span>
            </div>
          ))}
        </div>
      </div>
    );
  } else if (obj.kind === "embed") {
    content = (
      <EmbedContent
        embed={obj.embed}
        width={obj.width}
        height={obj.height}
        active={selected}
        onNeedsPaint={onNeedsPaint}
      />
    );
  }

  return (
    <div
      ref={setRoot}
      id={`mtny-${obj.id}`}
      className={`mtny-object${selected ? " mtny-object--selected" : ""}${editing ? " mtny-object--editing" : ""}`}
      data-mtny-id={obj.id}
      data-x={obj.x}
      data-y={obj.y}
      data-rotation={obj.rotation}
      style={{
        width: outerW,
        minHeight: outerH,
        position: "relative",
        pointerEvents: editing || selected ? "auto" : "none",
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={(e) => {
        if (obj.kind === "text" || obj.kind === "table" || obj.kind === "shape") {
          e.stopPropagation();
          onStartEdit();
        }
      }}
    >
      {selected && !editing ? (
        <>
          <div
            className="mtny-chrome mtny-chrome--drag" data-testid="mtny-drag-handle"
            title="Drag"
            onMouseDown={startDrag}
          />
          <div
            className="mtny-chrome mtny-chrome--resize" data-testid="mtny-resize-handle"
            title="Resize"
            onMouseDown={(e) => startResize(e, "box")}
          />
          <div
            className="mtny-chrome mtny-chrome--rotate"
            title="Rotate"
            onMouseDown={startRotate}
          />
        </>
      ) : null}
      {content}
    </div>
  );
}
