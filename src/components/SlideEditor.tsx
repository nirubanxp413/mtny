import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Layer, Rect, Stage } from "react-konva";
import { layoutDocument, layoutSlide } from "../model/layoutEngine";
import {
  createChartNode,
  createShapeNode,
  createTableNode,
  createTextNode,
  createEmptySlide,
} from "../model/factory";
import { loadDocument, saveDocument } from "../model/persistence";
import { duplicateNodeInSlide, duplicateSlide } from "../model/patches";
import { collectRenderableNodeIds } from "../model/renderOrder";
import { resolveTextStyle } from "../model/theme";
import type { DocumentModel, SlideNode } from "../model/types";
import { SLIDE_H, SLIDE_W } from "../model/types";
import { TextBlock } from "./TextBlock";
import { TableBlock } from "./TableBlock";
import { ShapeBlock } from "./ShapeBlock";
import { ChartBlock } from "./ChartBlock";

const SAVE_DEBOUNCE_MS = 400;

export function SlideEditor() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: SLIDE_W, h: SLIDE_H });
  const [doc, setDoc] = useState<DocumentModel>(() => loadDocument());
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const laidOut = useMemo(() => layoutDocument(doc), [doc]);
  const activeSlide = laidOut.slides[slideIndex];
  const tenant = doc.tenantStyleOverrides;

  useEffect(() => {
    const t = window.setTimeout(() => saveDocument(doc), SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [doc]);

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "d") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA")
      ) {
        return;
      }
      e.preventDefault();
      if (!activeSlide || !selectedId) return;
      setDoc((d) =>
        layoutDocument(duplicateNodeInSlide(d, activeSlide.id, selectedId)),
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeSlide, selectedId]);

  const scale = (size.w / SLIDE_W) * zoom;

  const updateNode = useCallback(
    (slideId: string, nodeId: string, patch: Partial<SlideNode>) => {
      setDoc((d) => {
        const slides = d.slides.map((s) => {
          if (s.id !== slideId) return s;
          const cur = s.nodes[nodeId];
          if (!cur) return s;
          return {
            ...s,
            nodes: { ...s.nodes, [nodeId]: { ...cur, ...patch } as SlideNode },
          };
        });
        return { ...d, slides };
      });
    },
    [],
  );

  /** Pin node at (x,y) after drag; dimensions stay from model + layout. */
  const commitPinnedPosition = useCallback(
    (slideId: string, nodeId: string, x: number, y: number) => {
      setDoc((d) => {
        const slides = d.slides.map((s) => {
          if (s.id !== slideId) return s;
          const cur = s.nodes[nodeId];
          if (!cur || cur.kind === "layout") return s;
          const fr = layoutSlide(s, d).nodes[nodeId]?.frame;
          if (!fr) return s;
          return {
            ...s,
            nodes: {
              ...s.nodes,
              [nodeId]: {
                ...cur,
                pinnedFrame: { x, y, width: fr.width, height: fr.height },
              } as SlideNode,
            },
          };
        });
        return { ...d, slides };
      });
    },
    [],
  );

  const commitPinnedResizeText = useCallback(
    (slideId: string, nodeId: string, width: number, height: number) => {
      setDoc((d) => {
        const slides = d.slides.map((s) => {
          if (s.id !== slideId) return s;
          const cur = s.nodes[nodeId];
          if (!cur || cur.kind !== "text") return s;
          const merged = { ...cur, width, height } as SlideNode;
          const slideTmp = {
            ...s,
            nodes: { ...s.nodes, [nodeId]: merged },
          };
          const fr = layoutSlide(slideTmp, d).nodes[nodeId]?.frame;
          if (!fr) return s;
          return {
            ...s,
            nodes: {
              ...s.nodes,
              [nodeId]: {
                ...merged,
                pinnedFrame: {
                  x: fr.x,
                  y: fr.y,
                  width: fr.width,
                  height: fr.height,
                },
              },
            },
          };
        });
        return { ...d, slides };
      });
    },
    [],
  );

  const commitPinnedResizeTable = useCallback(
    (
      slideId: string,
      nodeId: string,
      patch: { columnWidths?: number[]; rowHeights?: number[] },
    ) => {
      setDoc((d) => {
        const slides = d.slides.map((s) => {
          if (s.id !== slideId) return s;
          const cur = s.nodes[nodeId];
          if (!cur || cur.kind !== "table") return s;
          const merged = { ...cur, ...patch } as SlideNode;
          const slideTmp = {
            ...s,
            nodes: { ...s.nodes, [nodeId]: merged },
          };
          const fr = layoutSlide(slideTmp, d).nodes[nodeId]?.frame;
          if (!fr) return s;
          return {
            ...s,
            nodes: {
              ...s.nodes,
              [nodeId]: {
                ...merged,
                pinnedFrame: {
                  x: fr.x,
                  y: fr.y,
                  width: fr.width,
                  height: fr.height,
                },
              },
            },
          };
        });
        return { ...d, slides };
      });
    },
    [],
  );

  const clearSelection = useCallback(() => {
    setSelectedId(null);
    setEditingId(null);
  }, []);

  const handleBgMouseDown = useCallback(() => {
    clearSelection();
  }, [clearSelection]);

  const addToRoot = useCallback(
    (make: (parentId: string) => SlideNode) => {
      if (!activeSlide) return;
      const root = activeSlide.nodes[activeSlide.rootId];
      if (!root || root.kind !== "layout") return;
      const node = make(root.id);
      setDoc((d) => {
        const slides = d.slides.map((s) => {
          if (s.id !== activeSlide.id) return s;
          const r = s.nodes[s.rootId];
          if (!r || r.kind !== "layout") return s;
          const childIds = [...r.childIds, node.id];
          return {
            ...s,
            nodes: {
              ...s.nodes,
              [r.id]: { ...r, childIds },
              [node.id]: node,
            },
          };
        });
        return { ...d, slides };
      });
      setSelectedId(node.id);
      if (node.kind === "text") setEditingId(node.id);
      else setEditingId(null);
    },
    [activeSlide],
  );

  if (!activeSlide) {
    return <p className="slide-error">No slides</p>;
  }

  const orderIds = collectRenderableNodeIds(activeSlide);

  return (
    <>
      <div className="slide-toolbar slide-toolbar--wrap">
        <span className="slide-toolbar__label">Deck</span>
        <input
          type="text"
          className="slide-deck-title"
          value={doc.presentation.title}
          onChange={(e) =>
            setDoc((d) => ({
              ...d,
              presentation: { ...d.presentation, title: e.target.value },
            }))
          }
          aria-label="Presentation title"
        />
        <button
          type="button"
          onClick={() => {
            setDoc((d) => {
              const s = createEmptySlide();
              const slides = [...d.slides, s];
              setSlideIndex(slides.length - 1);
              return {
                ...d,
                slides,
              };
            });
            clearSelection();
          }}
        >
          + Slide
        </button>
        <button
          type="button"
          onClick={() => {
            if (!activeSlide) return;
            setDoc((d) => duplicateSlide(d, activeSlide.id));
            setSlideIndex((i) => i + 1);
          }}
        >
          Duplicate slide
        </button>
        <button
          type="button"
          disabled={doc.slides.length <= 1}
          onClick={() => {
            if (doc.slides.length <= 1) return;
            setDoc((d) => ({
              ...d,
              slides: d.slides.filter((_, j) => j !== slideIndex),
            }));
            setSlideIndex((i) => Math.max(0, i - 1));
            clearSelection();
          }}
        >
          Delete slide
        </button>
      </div>

      <div className="slides-panel">
        {laidOut.slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`slides-thumb${i === slideIndex ? " is-active" : ""}`}
            onClick={() => {
              setSlideIndex(i);
              clearSelection();
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="slide-toolbar">
        <span className="slide-toolbar__label">Add</span>
        <button
          type="button"
          onClick={() =>
            addToRoot((pid) => createTextNode(pid, "text.body"))
          }
        >
          Text
        </button>
        <button type="button" onClick={() => addToRoot(createTableNode)}>
          Table
        </button>
        <button
          type="button"
          onClick={() => addToRoot((pid) => createShapeNode(pid, "rect"))}
        >
          Rectangle
        </button>
        <button
          type="button"
          onClick={() => addToRoot((pid) => createShapeNode(pid, "ellipse"))}
        >
          Ellipse
        </button>
        <button
          type="button"
          onClick={() => addToRoot((pid) => createShapeNode(pid, "triangle"))}
        >
          Triangle
        </button>
        <button
          type="button"
          onClick={() => addToRoot((pid) => createShapeNode(pid, "star"))}
        >
          Star
        </button>
        <button
          type="button"
          onClick={() => addToRoot((pid) => createShapeNode(pid, "arrow"))}
        >
          Arrow
        </button>
        <button type="button" onClick={() => addToRoot(createChartNode)}>
          Chart
        </button>
        <span className="slide-toolbar__label">View</span>
        <button type="button" onClick={() => setZoom((z) => Math.min(2, z + 0.1))}>
          Zoom +
        </button>
        <button type="button" onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}>
          Zoom −
        </button>
        <button type="button" onClick={() => setZoom(1)}>
          Reset zoom
        </button>
        <span className="slide-meta">
          {Math.round(zoom * 100)}% · Saved locally
        </span>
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
                width={SLIDE_W}
                height={SLIDE_H}
                fill="#f8fafc"
                stroke="#e2e8f0"
                strokeWidth={1}
                onMouseDown={handleBgMouseDown}
              />
              {orderIds.map((id) => {
                const item = activeSlide.nodes[id];
                if (!item?.frame) return null;
                const fr = item.frame;

                if (item.kind === "text") {
                  const style = resolveTextStyle(item.styleRef, tenant);
                  return (
                    <TextBlock
                      key={item.id}
                      item={item}
                      frame={fr}
                      style={style}
                      selected={selectedId === item.id}
                      editing={editingId === item.id}
                      stageScale={scale}
                      onSelect={() => {
                        setSelectedId(item.id);
                        setEditingId(item.id);
                      }}
                      onChangeContent={(content) =>
                        updateNode(activeSlide.id, item.id, { content })
                      }
                      onResize={(width, height) =>
                        commitPinnedResizeText(
                          activeSlide.id,
                          item.id,
                          width,
                          height,
                        )
                      }
                      onDragEnd={(x, y) =>
                        commitPinnedPosition(activeSlide.id, item.id, x, y)
                      }
                    />
                  );
                }
                if (item.kind === "table") {
                  return (
                    <TableBlock
                      key={item.id}
                      item={item}
                      frame={fr}
                      selected={selectedId === item.id}
                      editing={editingId === item.id}
                      onSelect={() => {
                        setSelectedId(item.id);
                        setEditingId(item.id);
                      }}
                      onChangeCells={(cells) =>
                        updateNode(activeSlide.id, item.id, { cells })
                      }
                      onUpdateGeometry={(patch) =>
                        commitPinnedResizeTable(activeSlide.id, item.id, patch)
                      }
                      stageScale={scale}
                      onDragEnd={(x, y) =>
                        commitPinnedPosition(activeSlide.id, item.id, x, y)
                      }
                    />
                  );
                }
                if (item.kind === "shape") {
                  return (
                    <ShapeBlock
                      key={item.id}
                      item={item}
                      frame={fr}
                      selected={selectedId === item.id}
                      onSelect={() => {
                        setSelectedId(item.id);
                        setEditingId(null);
                      }}
                      onDragEnd={(x, y) =>
                        commitPinnedPosition(activeSlide.id, item.id, x, y)
                      }
                    />
                  );
                }
                if (item.kind === "chart") {
                  return (
                    <ChartBlock
                      key={item.id}
                      item={item}
                      frame={fr}
                      selected={selectedId === item.id}
                      onSelect={() => {
                        setSelectedId(item.id);
                        setEditingId(null);
                      }}
                      onDragEnd={(x, y) =>
                        commitPinnedPosition(activeSlide.id, item.id, x, y)
                      }
                    />
                  );
                }
                return null;
              })}
            </Layer>
          </Stage>
        </div>
      </div>
    </>
  );
}
