import { useCallback, useMemo } from "react";
import { Group, Line, Rect } from "react-konva";
import { scaleBand, scaleLinear } from "d3-scale";
import type { ChartNode } from "../model/types";
import type { Rect as GeomRect } from "../model/types";
import { SLIDE_H, SLIDE_W } from "../model/types";

type Props = {
  item: ChartNode;
  frame: GeomRect;
  selected: boolean;
  onSelect: () => void;
  onDragEnd: (x: number, y: number) => void;
};

export function ChartBlock({ item, frame, selected, onSelect, onDragEnd }: Props) {
  const w = frame.width;
  const h = frame.height;

  const handleDragEnd = useCallback(
    (e: { target: { x: () => number; y: () => number } }) => {
      onDragEnd(e.target.x(), e.target.y());
    },
    [onDragEnd],
  );

  const dragBound = useCallback(
    (pos: { x: number; y: number }) => {
      const maxX = Math.max(0, SLIDE_W - w);
      const maxY = Math.max(0, SLIDE_H - h);
      return {
        x: Math.min(Math.max(0, pos.x), maxX),
        y: Math.min(Math.max(0, pos.y), maxY),
      };
    },
    [h, w],
  );
  const pad = item.padding;
  const innerW = Math.max(1, w - pad * 2);
  const innerH = Math.max(1, h - pad * 2);
  const data = item.data;
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  const barRects = useMemo(() => {
    if (item.chartType !== "bar") return [];
    const x = scaleBand<string>()
      .domain(data.map((d) => d.label))
      .range([0, innerW])
      .padding(0.25);
    const y = scaleLinear().domain([0, maxVal]).nice().range([innerH, 0]);
    return data.map((d) => ({
      key: d.label,
      x: (x(d.label) ?? 0) + pad,
      y: y(d.value) + pad,
      bw: x.bandwidth(),
      bh: innerH - (y(d.value) ?? 0),
    }));
  }, [data, innerH, innerW, item.chartType, maxVal, pad]);

  const linePoints = useMemo(() => {
    if (item.chartType !== "line" || data.length === 0) return [];
    const x = scaleLinear()
      .domain([0, Math.max(1, data.length - 1)])
      .range([0, innerW]);
    const y = scaleLinear().domain([0, maxVal]).nice().range([innerH, 0]);
    const flat: number[] = [];
    data.forEach((d, i) => {
      flat.push(x(i) + pad, y(d.value) + pad);
    });
    return flat;
  }, [data, innerH, innerW, item.chartType, maxVal, pad]);

  const lineDots = useMemo(() => {
    if (item.chartType !== "line" || data.length === 0) return [];
    const x = scaleLinear()
      .domain([0, Math.max(1, data.length - 1)])
      .range([0, innerW]);
    const y = scaleLinear().domain([0, maxVal]).nice().range([innerH, 0]);
    return data.map((d, i) => ({
      cx: x(i) + pad,
      cy: y(d.value) + pad,
    }));
  }, [data, innerH, innerW, item.chartType, maxVal, pad]);

  return (
    <Group
      x={frame.x}
      y={frame.y}
      draggable
      dragBoundFunc={dragBound}
      onDragEnd={handleDragEnd}
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
    >
      <Rect width={w} height={h} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1} />
      {item.chartType === "bar"
        ? barRects.map((b) => (
            <Rect
              key={b.key}
              x={b.x}
              y={b.y}
              width={b.bw}
              height={b.bh}
              fill="#2563eb"
              cornerRadius={2}
            />
          ))
        : null}
      {item.chartType === "line" && linePoints.length >= 4 ? (
        <Line
          points={linePoints}
          stroke="#2563eb"
          strokeWidth={2}
          lineCap="round"
          lineJoin="round"
        />
      ) : null}
      {item.chartType === "line"
        ? lineDots.map((d, i) => (
            <Rect
              key={i}
              x={d.cx - 3}
              y={d.cy - 3}
              width={6}
              height={6}
              fill="#1d4ed8"
              cornerRadius={3}
            />
          ))
        : null}
      {selected ? (
        <Rect
          x={-2}
          y={-2}
          width={w + 4}
          height={h + 4}
          stroke="#2563eb"
          strokeWidth={2}
          listening={false}
        />
      ) : null}
    </Group>
  );
}
