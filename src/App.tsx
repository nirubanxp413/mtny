import { SlideEditor } from "./components/SlideEditor";

export default function App() {
  return (
    <div className="slide-shell">
      <header>
        <h1 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 600 }}>
          Konva slide editor
        </h1>
        <p style={{ margin: "6px 0 0", fontSize: 14, color: "#8b919d" }}>
          16:9 canvas — add text (rich, lists), tables, and shapes. Click an
          object to edit text; drag to move.
        </p>
      </header>
      <SlideEditor />
    </div>
  );
}
