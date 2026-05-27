export function FormatBar() {
  const run = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
  };
  return (
    <div className="mtny-format-bar">
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => run("bold")}>
        Bold
      </button>
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => run("italic")}>
        Italic
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => run("insertUnorderedList")}
      >
        Bullets
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => run("insertOrderedList")}
      >
        Numbered
      </button>
    </div>
  );
}
