import { useState } from "react";
import { SlideEditor } from "./components/SlideEditor";
import { MtnyEditor } from "./mtny/MtnyEditor";

type View = "mtny" | "konva";

export default function App() {
  const [view, setView] = useState<View>("mtny");

  return (
    <div className="slide-shell">
      <header>
        <h1 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 600 }}>
          {view === "mtny" ? "mtny" : "Konva"} slide editor
        </h1>
        <p style={{ margin: "6px 0 0", fontSize: 14, color: "#8b919d" }}>
          {view === "mtny"
            ? "1920×1080 HTML-in-Canvas POC (Chromium + canvas-draw-element flag)."
            : "Legacy Konva overlay editor — 1280×720."}
        </p>
      </header>

      <div className="mtny-view-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-pressed={view === "mtny"}
          onClick={() => setView("mtny")}
        >
          mtny (HTML-in-Canvas)
        </button>
        <button
          type="button"
          role="tab"
          aria-pressed={view === "konva"}
          onClick={() => setView("konva")}
        >
          Konva (legacy)
        </button>
      </div>

      {view === "mtny" ? <MtnyEditor /> : <SlideEditor />}
    </div>
  );
}
