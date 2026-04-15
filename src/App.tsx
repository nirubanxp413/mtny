import { SlideEditor } from "./components/SlideEditor";

export default function App() {
  return (
    <div className="slide-shell">
      <header>
        <h1 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 600 }}>
          Konva slide editor
        </h1>
        <p style={{ margin: "6px 0 0", fontSize: 14, color: "#8b919d" }}>
          Structured rich text, flex layout engine, D3 charts, local persistence.
          Cmd/Ctrl+D duplicates the selected object.
        </p>
      </header>
      <SlideEditor />
    </div>
  );
}
