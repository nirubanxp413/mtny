import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Group, Rect } from "react-konva";
import { Html } from "react-konva-utils";
import type { Rect as GeomRect } from "../model/types";
import type { TextNode } from "../model/types";
import { SLIDE_H, SLIDE_W } from "../model/types";
import { htmlToRichDoc, richTextToHtml } from "../model/richTextHtml";
import type { TextStyleResolved } from "../model/types";

const MIN_W = 120;
const MIN_H = 48;

type Props = {
  item: TextNode;
  frame: GeomRect;
  style: TextStyleResolved;
  selected: boolean;
  editing: boolean;
  stageScale: number;
  onSelect: () => void;
  onChangeContent: (doc: TextNode["content"]) => void;
  onResize: (width: number, height: number) => void;
  onDragEnd: (x: number, y: number) => void;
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
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => run("bold")}
      >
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
        onClick={() => run("justifyLeft")}
      >
        Left
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => run("justifyCenter")}
      >
        Center
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => run("justifyRight")}
      >
        Right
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
  frame,
  style,
  selected,
  editing,
  stageScale,
  onSelect,
  onChangeContent,
  onResize,
  onDragEnd,
}: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const wasEditing = useRef(false);

  useEffect(() => {
    if (editing && editorRef.current) {
      if (!wasEditing.current) {
        editorRef.current.innerHTML = richTextToHtml(item.content);
        requestAnimationFrame(() => {
          if (editorRef.current) {
            editorRef.current.focus();
            focusEnd(editorRef.current);
          }
        });
      }
    }
    wasEditing.current = editing;
  }, [editing, item.content, item.id]);

  const handleDragEnd = useCallback(
    (e: { target: { x: () => number; y: () => number } }) => {
      onDragEnd(e.target.x(), e.target.y());
    },
    [onDragEnd],
  );

  const dragBound = useCallback(
    (pos: { x: number; y: number }) => {
      const maxX = Math.max(0, SLIDE_W - frame.width);
      const maxY = Math.max(0, SLIDE_H - frame.height);
      return {
        x: Math.min(Math.max(0, pos.x), maxX),
        y: Math.min(Math.max(0, pos.y), maxY),
      };
    },
    [frame.height, frame.width],
  );

  const syncFromEditor = useCallback(() => {
    if (editorRef.current) {
      onChangeContent(htmlToRichDoc(editorRef.current.innerHTML));
    }
  }, [onChangeContent]);

  const startResize = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = frame.width;
      const startH = frame.height;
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
    [frame.height, frame.width, onResize, stageScale],
  );

  const fontCss = `${style.fontSize}px ${style.fontFamily}`;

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
        width={frame.width}
        height={frame.height}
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
            width: frame.width,
            height: frame.height,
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
              onInput={syncFromEditor}
              onBlur={syncFromEditor}
              onMouseDown={(e) => e.stopPropagation()}
              style={{
                font: fontCss,
                lineHeight: style.lineHeight,
                color: style.color,
                background: "#fff",
              }}
            />
          ) : (
            <div
              className="rich-text rich-preview"
              style={{
                pointerEvents: "none",
                font: fontCss,
                lineHeight: style.lineHeight,
                color: style.color,
                background: "#fff",
              }}
              dangerouslySetInnerHTML={{
                __html: richTextToHtml(item.content),
              }}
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
