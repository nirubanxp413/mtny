import type { RichTextDoc } from "./types";
import type { TextStyleResolved } from "./types";

/** Rough line count for layout (monospace-ish heuristic). */
export function estimateTextHeight(
  doc: RichTextDoc,
  width: number,
  style: TextStyleResolved,
): number {
  const charW = style.fontSize * 0.62;
  const linePx = style.fontSize * style.lineHeight;
  const charsPerLine = Math.max(8, Math.floor(width / charW));
  let lines = 0;
  for (const b of doc.blocks) {
    if (b.type === "paragraph") {
      const len = b.spans.reduce((a, s) => a + s.text.length, 0) || 1;
      lines += Math.ceil(len / charsPerLine);
    } else {
      lines += 1;
    }
  }
  const blockGap = 4;
  const h =
    lines * linePx +
    Math.max(0, doc.blocks.length - 1) * blockGap +
    style.fontSize * 0.25;
  return Math.max(linePx * 2, Math.ceil(h));
}

export function richTextPlainPreview(doc: RichTextDoc, maxLen = 80): string {
  const parts: string[] = [];
  for (const b of doc.blocks) {
    const t = b.spans.map((s) => s.text).join("");
    if (b.type === "bullet") parts.push(`• ${t}`);
    else if (b.type === "numbered") parts.push(`${t}`);
    else parts.push(t);
  }
  const s = parts.join(" ").replace(/\s+/g, " ").trim();
  return s.length > maxLen ? `${s.slice(0, maxLen)}…` : s;
}
