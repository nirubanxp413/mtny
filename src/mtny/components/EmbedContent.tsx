import { useEffect, useRef } from "react";
import type { EmbedKind } from "../types";

type Props = {
  embed: EmbedKind;
  width: number;
  height: number;
  active: boolean;
  onNeedsPaint: () => void;
};

/** Lightweight p5 / Three demos mounted inside canvas DOM (repainted via HTML-in-Canvas). */
export function EmbedContent({ embed, width, height, active, onNeedsPaint }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = "";
    let disposed = false;
    let raf = 0;

    if (embed === "p5") {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.style.display = "block";
      canvas.style.background = "#0f172a";
      host.appendChild(canvas);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      let t = 0;
      const loop = () => {
        if (disposed) return;
        t += 0.02;
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, width, height);
        const n = 5;
        for (let i = 0; i < n; i++) {
          const x =
            width / 2 + Math.cos(t + (i * Math.PI * 2) / n) * (width * 0.28);
          const y =
            height / 2 + Math.sin(t * 1.3 + (i * Math.PI * 2) / n) * (height * 0.28);
          ctx.beginPath();
          ctx.arc(x, y, 14 + i * 3, 0, Math.PI * 2);
          ctx.fillStyle = `hsl(${(t * 40 + i * 50) % 360}, 75%, 60%)`;
          ctx.fill();
        }
        ctx.fillStyle = "#94a3b8";
        ctx.font = "12px system-ui";
        ctx.fillText("p5-style sketch (POC)", 8, height - 10);
        onNeedsPaint();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.style.display = "block";
      canvas.style.background = "#111827";
      host.appendChild(canvas);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      let t = 0;
      const loop = () => {
        if (disposed) return;
        t += 0.015;
        ctx.fillStyle = "#111827";
        ctx.fillRect(0, 0, width, height);
        const cx = width / 2;
        const cy = height / 2;
        const size = Math.min(width, height) * 0.22;
        const verts = [
          [-1, -1, 1],
          [1, -1, 1],
          [1, 1, 1],
          [-1, 1, 1],
          [-1, -1, -1],
          [1, -1, -1],
          [1, 1, -1],
          [-1, 1, -1],
        ];
        const edges = [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
          [4, 5],
          [5, 6],
          [6, 7],
          [7, 4],
          [0, 4],
          [1, 5],
          [2, 6],
          [3, 7],
        ];
        const rotY = t;
        const rotX = t * 0.7;
        const project = (x: number, y: number, z: number) => {
          let x1 = x;
          let y1 = y * Math.cos(rotX) - z * Math.sin(rotX);
          let z1 = y * Math.sin(rotX) + z * Math.cos(rotX);
          const x2 = x1 * Math.cos(rotY) + z1 * Math.sin(rotY);
          const z2 = -x1 * Math.sin(rotY) + z1 * Math.cos(rotY);
          const f = 2.5 / (2.5 + z2);
          return { x: cx + x2 * size * f, y: cy + y1 * size * f };
        };
        ctx.strokeStyle = "#60a5fa";
        ctx.lineWidth = 2;
        const pts = verts.map(([x, y, z]) => project(x, y, z));
        for (const [a, b] of edges) {
          ctx.beginPath();
          ctx.moveTo(pts[a]!.x, pts[a]!.y);
          ctx.lineTo(pts[b]!.x, pts[b]!.y);
          ctx.stroke();
        }
        ctx.fillStyle = "#94a3b8";
        ctx.font = "12px system-ui";
        ctx.fillText("Three-style wireframe (POC)", 8, height - 10);
        onNeedsPaint();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      host.innerHTML = "";
    };
  }, [embed, width, height, onNeedsPaint]);

  return (
    <div
      ref={hostRef}
      className="mtny-embed-host"
      style={{ width, height, pointerEvents: active ? "auto" : "none" }}
    />
  );
}
