import { useCallback, useEffect, useRef, useState } from "react";
import { Layer, Rect, Stage } from "react-konva";
import type { ShapeKind, SlideItem } from "../types";
import { newId } from "../types";
import { TextBlock } from "./TextBlock";
import { TableBlock } from "./TableBlock";
import { ShapeBlock } from "./ShapeBlock";

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

const defaultTextHtml =
  "<p>Click once to edit. Use the toolbar for bold, lists, and more.</p>";

function createText(): SlideItem {
  return {
    kind: "text",
    id: newId(),
    x: 120,
    y: 120,
    width: 420,
    height: 160,
    html: defaultTextHtml,
  };
}

function createTable(): SlideItem {
  const rows = 3;
  const cols = 4;
  const cells = Array.from({ length: rows * cols }, (_, i) => `Cell ${i + 1}`);
  const cw = 120;
  const ch = 36;
  return {
    kind: "table",
    id: newId(),
    x: 120,
    y: 320,
    rows,
    cols,
    columnWidths: Array.from({ length: cols }, () => cw),
    rowHeights: Array.from({ length: rows }, () => ch),
    cells,
  };
}

function createShape(shape: ShapeKind): SlideItem {
  return {
    kind: "shape",
    id: newId(),
    x: 600,
    y: 180,
    shape,
    width: 140,
    height: 100,
    fill: "#93c5fd",
    stroke: "#1d4ed8",
    strokeWidth: 2,
  };
}

export function SlideEditor() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: LOGICAL_W, h: LOGICAL_H });
  const [items, setItems] = useState<SlideItem[]>([
    createText(),
    createTable(),
    createShape("rect"),
  ]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      if (w <= 0) return;
      setSize({ w, h: (w * 9) / 16 });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = size.w / LOGICAL_W;

  const updateItem = useCallback((id: string, patch: Partial<SlideItem>) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? ({ ...it, ...patch } as SlideItem) : it)),
    );
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedId(null);
    setEditingId(null);
  }, []);

  const handleBgMouseDown = useCallback(() => {
    clearSelection();
  }, [clearSelection]);

  return (
    <>
      <div className="slide-toolbar">
        <span className="slide-toolbar__label">Add</span>
        <button
          type="button"
          onClick={() => {
            const t = createText();
            setItems((p) => [...p, t]);
            setSelectedId(t.id);
            setEditingId(t.id);
          }}
        >
          Text
        </button>
        <button
          type="button"
          onClick={() => {
            const t = createTable();
            setItems((p) => [...p, t]);
            setSelectedId(t.id);
            setEditingId(t.id);
          }}
        >
          Table
        </button>
        <button
          type="button"
          onClick={() => {
            const s = createShape("rect");
            setItems((p) => [...p, s]);
            setSelectedId(s.id);
          }}
        >
          Rectangle
        </button>
        <button
          type="button"
          onClick={() => {
            const s = createShape("ellipse");
            setItems((p) => [...p, s]);
            setSelectedId(s.id);
          }}
        >
          Ellipse
        </button>
        <button
          type="button"
          onClick={() => {
            const s = createShape("triangle");
            setItems((p) => [...p, s]);
            setSelectedId(s.id);
          }}
        >
          Triangle
        </button>
        <button
          type="button"
          onClick={() => {
            const s = createShape("star");
            setItems((p) => [...p, s]);
            setSelectedId(s.id);
          }}
        >
          Star
        </button>
        <button
          type="button"
          onClick={() => {
            const s = createShape("arrow");
            setItems((p) => [...p, s]);
            setSelectedId(s.id);
          }}
        >
          Arrow
        </button>
      </div>

      <div
        ref={wrapRef}
        className="slide-stage-wrap"
        style={{ minHeight: 360 }}
      >
        <div className="slide-stage-inner">
          <Stage width={size.w} height={size.h}>
            <Layer scaleX={scale} scaleY={scale} x={0} y={0}>
              <Rect
                x={0}
                y={0}
                width={LOGICAL_W}
                height={LOGICAL_H}
                fill="#f8fafc"
                stroke="#e2e8f0"
                strokeWidth={1}
                onMouseDown={handleBgMouseDown}
              />
              {items.map((item) => {
                if (item.kind === "text") {
                  return (
                    <TextBlock
                      key={item.id}
                      item={item}
                      selected={selectedId === item.id}
                      editing={editingId === item.id}
                      stageScale={scale}
                      onSelect={() => {
                        setSelectedId(item.id);
                        setEditingId(item.id);
                      }}
                      onChangeHtml={(html) =>
                        updateItem(item.id, { html } as Partial<SlideItem>)
                      }
                      onMove={(x, y) => updateItem(item.id, { x, y })}
                      onResize={(width, height) =>
                        updateItem(item.id, { width, height })
                      }
                    />
                  );
                }
                if (item.kind === "table") {
                  return (
                    <TableBlock
                      key={item.id}
                      item={item}
                      selected={selectedId === item.id}
                      editing={editingId === item.id}
                      onSelect={() => {
                        setSelectedId(item.id);
                        setEditingId(item.id);
                      }}
                      onChangeCells={(cells) =>
                        updateItem(item.id, { cells } as Partial<SlideItem>)
                      }
                      onUpdateGeometry={(patch) =>
                        updateItem(item.id, patch as Partial<SlideItem>)
                      }
                      stageScale={scale}
                      onMove={(x, y) => updateItem(item.id, { x, y })}
                    />
                  );
                }
                return (
                  <ShapeBlock
                    key={item.id}
                    item={item}
                    selected={selectedId === item.id}
                    onSelect={() => {
                      setSelectedId(item.id);
                      setEditingId(null);
                    }}
                    onMove={(x, y) => updateItem(item.id, { x, y })}
                  />
                );
              })}
            </Layer>
          </Stage>
        </div>
      </div>
    </>
  );
}
