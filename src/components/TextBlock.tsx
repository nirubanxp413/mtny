import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Group, Rect } from "react-konva";
import { Html } from "react-konva-utils";
import type { TextItem } from "../types";

const MIN_W = 120;
const MIN_H = 48;

type Props = {
  item: TextItem;
  selected: boolean;
  editing: boolean;
  stageScale: number;
  onSelect: () => void;
  onChangeHtml: (html: string) => void;
  onMove: (x: number, y: number) => void;
  onResize: (width: number, height: number) => void;
};

function focusEnd(el: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

function FormatBar() {
  const run = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
  };
  return (
    <div className="format-bar">
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => run("bold")}>
        Bold
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => run("italic")}
      >
        Italic
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => run("underline")}
      >
        Underline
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
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => run("formatBlock", "p")}
      >
        Paragraph
      </button>
    </div>
  );
}

export function TextBlock({
  item,
  selected,
  editing,
  stageScale,
  onSelect,
  onChangeHtml,
  onMove,
  onResize,
}: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const wasEditing = useRef(false);

  useEffect(() => {
    if (editing && editorRef.current) {
      if (!wasEditing.current) {
        editorRef.current.innerHTML = item.html;
        requestAnimationFrame(() => {
          if (editorRef.current) {
            editorRef.current.focus();
            focusEnd(editorRef.current);
          }
        });
      }
    }
    wasEditing.current = editing;
  }, [editing, item.html, item.id]);

  const handleDragEnd = useCallback(
    (e: { target: { x: () => number; y: () => number } }) => {
      onMove(e.target.x(), e.target.y());
    },
    [onMove],
  );

  const syncHtmlFromEditor = useCallback(() => {
    if (editorRef.current) {
      onChangeHtml(editorRef.current.innerHTML);
    }
  }, [onChangeHtml]);

  const startResize = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = item.width;
      const startH = item.height;
      const scale = stageScale > 0 ? stageScale : 1;

      const onMove = (ev: MouseEvent) => {
        const dx = (ev.clientX - startX) / scale;
        const dy = (ev.clientY - startY) / scale;
        onResize(
          Math.max(MIN_W, Math.round(startW + dx)),
          Math.max(MIN_H, Math.round(startH + dy)),
        );
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [item.height, item.width, onResize, stageScale],
  );

  return (
    <Group
      x={item.x}
      y={item.y}
      draggable={!editing}
      onDragEnd={handleDragEnd}
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
    >
      <Rect
        width={item.width}
        height={item.height}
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
          style={{
            width: item.width,
            height: item.height,
            position: "relative",
          }}
        >
          {editing ? <FormatBar /> : null}
          {editing ? (
            <div
              ref={editorRef}
              className="rich-text rich-editor"
              contentEditable
              suppressContentEditableWarning
              onInput={syncHtmlFromEditor}
              onBlur={syncHtmlFromEditor}
              onMouseDown={(e) => e.stopPropagation()}
            />
          ) : (
            <div
              className="rich-text rich-preview"
              style={{ pointerEvents: "none" }}
              dangerouslySetInnerHTML={{ __html: item.html }}
            />
          )}
          {selected ? (
            <div
              className="text-resize-handle"
              role="presentation"
              title="Resize"
              onMouseDown={startResize}
            />
          ) : null}
        </div>
      </Html>
    </Group>
  );
}
