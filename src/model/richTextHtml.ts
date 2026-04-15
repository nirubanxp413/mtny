import type { RichBlock, RichTextDoc, TextSpan } from "./types";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function spanToHtml(s: TextSpan): string {
  let t = escapeHtml(s.text);
  if (s.bold) t = `<strong>${t}</strong>`;
  if (s.italic) t = `<em>${t}</em>`;
  if (s.underline) t = `<u>${t}</u>`;
  return t;
}

function blockToHtml(b: RichBlock): string {
  const inner = b.spans.map(spanToHtml).join("");
  if (b.type === "paragraph") {
    const align =
      b.align === "center"
        ? ' style="text-align:center"'
        : b.align === "right"
          ? ' style="text-align:right"'
          : "";
    return `<p${align}>${inner}</p>`;
  }
  if (b.type === "bullet") return `<ul><li>${inner}</li></ul>`;
  return `<ol><li>${inner}</li></ol>`;
}

export function richTextToHtml(doc: RichTextDoc): string {
  return doc.blocks.map(blockToHtml).join("");
}

export function htmlToRichDoc(html: string): RichTextDoc {
  if (typeof document === "undefined") {
    return {
      blocks: [
        {
          type: "paragraph",
          spans: [{ text: html.replace(/<[^>]+>/g, "") || " " }],
        },
      ],
    };
  }
  const el = document.createElement("div");
  el.innerHTML = html || "<p></p>";
  const blocks: RichTextDoc["blocks"] = [];

  function spansFrom(el: HTMLElement): TextSpan[] {
    const out: TextSpan[] = [];
    const walk = (
      n: Node,
      marks: { b?: boolean; i?: boolean; u?: boolean },
    ) => {
      if (n.nodeType === Node.TEXT_NODE) {
        const t = n.textContent ?? "";
        if (t)
          out.push({
            text: t,
            bold: marks.b,
            italic: marks.i,
            underline: marks.u,
          });
        return;
      }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      const e = n as HTMLElement;
      const tag = e.tagName.toLowerCase();
      const next = { ...marks };
      if (tag === "strong" || tag === "b") next.b = true;
      if (tag === "em" || tag === "i") next.i = true;
      if (tag === "u") next.u = true;
      for (const c of Array.from(e.childNodes)) walk(c, next);
    };
    walk(el, {});
    if (out.length === 0) out.push({ text: " " });
    return out;
  }

  const blockEls = el.querySelectorAll("p, li");
  if (blockEls.length === 0) {
    blocks.push({ type: "paragraph", spans: spansFrom(el) });
  } else {
    blockEls.forEach((be) => {
      const parent = be.parentElement?.tagName.toLowerCase();
      if (be.tagName.toLowerCase() === "li") {
        if (parent === "ol") {
          blocks.push({
            type: "numbered",
            spans: spansFrom(be as HTMLElement),
          });
        } else {
          blocks.push({
            type: "bullet",
            spans: spansFrom(be as HTMLElement),
          });
        }
      } else {
        const p = be as HTMLElement;
        let align: "left" | "center" | "right" | undefined;
        const ta = p.style.textAlign;
        if (ta === "center") align = "center";
        else if (ta === "right") align = "right";
        else align = "left";
        blocks.push({
          type: "paragraph",
          spans: spansFrom(p),
          align: align === "left" ? undefined : align,
        });
      }
    });
  }

  return {
    blocks: blocks.length ? blocks : [{ type: "paragraph", spans: [{ text: " " }] }],
  };
}
