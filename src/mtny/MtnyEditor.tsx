import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { bindCanvasResize, paintSlide, type PaintContext } from "./canvasEngine";
import { MtnyObjectNode } from "./components/MtnyObjectNode";
import {
  createChart,
  createEmbed,
  createShape,
  createStack,
  createGrid,
  createSvg,
  createTable,
  createText,
  defaultScene,
} from "./factories";
import type { MtnyObject } from "./types";
import { SLIDE_H, SLIDE_W, supportsHtmlInCanvas } from "./types";
import "./mtny.css";

export function MtnyEditor() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paintCtxRef = useRef<PaintContext | null>(null);
  const rootMapRef = useRef<Map<string, HTMLElement>>(new Map());
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  const [ready, setReady] = useState(false);
  const [supported] = useState(() => supportsHtmlInCanvas());
  const [objects, setObjects] = useState<MtnyObject[]>(() => defaultScene());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const sortedIds = useMemo(
    () =>
      [...objects]
        .sort((a, b) => a.zIndex - b.zIndex)
        .map((o) => o.id),
    [objects],
  );

  const requestPaint = useCallback(() => {
    canvasRef.current?.requestPaint?.();
  }, []);

  const runPaint = useCallback(() => {
    const ctx = paintCtxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;
    paintSlide(ctx, sortedIds, rootMapRef.current, selectedId);
  }, [selectedId, sortedIds]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !supported) return;

    canvas.setAttribute("layoutsubtree", "");
    canvas.layoutsubtree = true;
    const ctx = canvas.getContext("2d");
    if (!ctx?.drawElementImage) return;

    canvas.onpaint = () => {
      runPaint();
    };

    const unbind = bindCanvasResize(canvas, wrap, (dpr) => {
      paintCtxRef.current = { canvas, ctx, dpr };
      requestPaint();
    });

    setReady(true);
    requestPaint();

    return () => {
      unbind();
      canvas.onpaint = null;
    };
  }, [supported, runPaint, requestPaint]);

  useEffect(() => {
    if (ready) requestPaint();
  }, [objects, selectedId, ready, requestPaint]);

  const patchObject = useCallback((id: string, patch: Partial<MtnyObject>) => {
    setObjects((prev) =>
      prev.map((o) => (o.id === id ? ({ ...o, ...patch } as MtnyObject) : o)),
    );
  }, []);

  const addObject = useCallback((item: MtnyObject) => {
    const maxZ = objects.reduce((m, o) => Math.max(m, o.zIndex), 0);
    const withZ = { ...item, zIndex: maxZ + 1 };
    setObjects((p) => [...p, withZ]);
    setSelectedId(withZ.id);
    setEditingId(
      withZ.kind === "text" || withZ.kind === "table" ? withZ.id : null,
    );
    requestPaint();
  }, [objects, requestPaint]);

  const bringForward = useCallback(() => {
    if (!selectedId) return;
    setObjects((prev) => {
      const sorted = [...prev].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((o) => o.id === selectedId);
      if (idx < 0 || idx >= sorted.length - 1) return prev;
      const next = [...sorted];
      const tmp = next[idx]!.zIndex;
      next[idx] = { ...next[idx]!, zIndex: next[idx + 1]!.zIndex };
      next[idx + 1] = { ...next[idx + 1]!, zIndex: tmp };
      return next;
    });
    requestPaint();
  }, [selectedId, requestPaint]);

  const sendBackward = useCallback(() => {
    if (!selectedId) return;
    setObjects((prev) => {
      const sorted = [...prev].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((o) => o.id === selectedId);
      if (idx <= 0) return prev;
      const next = [...sorted];
      const tmp = next[idx]!.zIndex;
      next[idx] = { ...next[idx]!, zIndex: next[idx - 1]!.zIndex };
      next[idx - 1] = { ...next[idx - 1]!, zIndex: tmp };
      return next;
    });
    requestPaint();
  }, [selectedId, requestPaint]);

  const displayScale = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.clientWidth <= 0) return 1;
    return canvas.clientWidth / SLIDE_W;
  }, []);

  const registerRoot = useCallback(
    (id: string, el: HTMLDivElement | null) => {
      if (el) rootMapRef.current.set(id, el);
      else rootMapRef.current.delete(id);
      requestPaint();
    },
    [requestPaint],
  );

  if (!supported) {
    return (
      <div className="mtny-unsupported">
        <h2>HTML-in-Canvas required</h2>
        <p>
          This POC uses the experimental{" "}
          <a href="https://github.com/WICG/html-in-canvas">HTML-in-Canvas</a> API.
          Enable it in Chromium:
        </p>
        <ol>
          <li>
            Open <code>chrome://flags/#canvas-draw-element</code>
          </li>
          <li>Set <strong>Enable the new drawElement API for Canvas</strong> to Enabled</li>
          <li>Restart the browser (Chrome Canary 149+ recommended)</li>
        </ol>
        <p>
          Slide size: {SLIDE_W}×{SLIDE_H} logical pixels.
        </p>
      </div>
    );
  }

  const canvasEl = canvasRef.current;

  return (
    <>
      <div className="mtny-banner" data-testid="mtny-banner">
        <strong>mtny POC</strong> — HTML-in-Canvas · {SLIDE_W}×{SLIDE_H} · Chromium only
      </div>

      <div className="slide-toolbar mtny-toolbar">
        <span className="slide-toolbar__label">Add</span>
        <button type="button" data-testid="add-text" onClick={() => addObject(createText())}>
          Text
        </button>
        <button type="button" data-testid="add-table" onClick={() => addObject(createTable())}>
          Table
        </button>
        <button type="button" data-testid="add-shape" onClick={() => addObject(createShape())}>
          Shape
        </button>
        <button type="button" onClick={() => addObject(createStack())}>
          Stack
        </button>
        <button type="button" data-testid="add-grid" onClick={() => addObject(createGrid())}>
          Grid
        </button>
        <button type="button" onClick={() => addObject(createSvg())}>
          SVG
        </button>
        <button type="button" data-testid="add-chart" onClick={() => addObject(createChart())}>
          Chart
        </button>
        <button type="button" data-testid="add-p5" onClick={() => addObject(createEmbed("p5"))}>
          p5 embed
        </button>
        <button type="button" onClick={() => addObject(createEmbed("three"))}>
          Three embed
        </button>
        <span className="slide-toolbar__label">Z-order</span>
        <button type="button" disabled={!selectedId} onClick={bringForward}>
          Forward
        </button>
        <button type="button" disabled={!selectedId} onClick={sendBackward}>
          Back
        </button>
      </div>

      <div
        ref={wrapRef}
        className="mtny-stage-wrap" data-testid="mtny-stage"
        onMouseDown={() => {
          setSelectedId(null);
          setEditingId(null);
        }}
      >
        <canvas
          ref={canvasRef}
          className="mtny-canvas" data-testid="mtny-canvas"
          width={SLIDE_W}
          height={SLIDE_H}
          onMouseDown={(e) => {
            if (e.target === canvasRef.current) {
              setSelectedId(null);
              setEditingId(null);
            }
          }}
        />
        {ready &&
          canvasEl &&
          objects.map((obj) =>
            createPortal(
              <MtnyObjectNode
                object={obj}
                selected={selectedId === obj.id}
                editing={editingId === obj.id}
                onRootRef={(el) => registerRoot(obj.id, el)}
                onSelect={() => {
                  setSelectedId(obj.id);
                  setEditingId(null);
                }}
                onStartEdit={() => {
                  setSelectedId(obj.id);
                  setEditingId(obj.id);
                }}
                onPatch={(patch) => patchObject(obj.id, patch)}
                onNeedsPaint={requestPaint}
                onDrag={(dx, dy) => {
                  if (!dragOriginRef.current) {
                    dragOriginRef.current = { x: obj.x, y: obj.y };
                  }
                  const origin = dragOriginRef.current;
                  const s = displayScale();
                  patchObject(obj.id, {
                    x: Math.round(origin.x + dx / s),
                    y: Math.round(origin.y + dy / s),
                  });
                }}
                onDragEnd={() => {
                  dragOriginRef.current = null;
                }}
              />,
              canvasEl,
              obj.id,
            ),
          )}
      </div>

      <p className="mtny-hint">
        Click to select · drag the top strip to move · corner to resize · rotate
        handle above · double-click text, table cells, or shapes to edit · embeds
        animate inside the canvas paint loop.
      </p>
    </>
  );
}
