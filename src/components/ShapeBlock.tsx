import { useCallback, type ReactNode } from "react";
import {
  Arrow,
  Ellipse,
  Group,
  Rect,
  RegularPolygon,
  Star,
} from "react-konva";
import type { ShapeItem } from "../types";

type Props = {
  item: ShapeItem;
  selected: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
};

export function ShapeBlock({ item, selected, onSelect, onMove }: Props) {
  const handleDragEnd = useCallback(
    (e: { target: { x: () => number; y: () => number } }) => {
      onMove(e.target.x(), e.target.y());
    },
    [onMove],
  );

  const { width: w, height: h, fill, stroke, strokeWidth } = item;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) / 2;

  const strokeProps = {
    stroke,
    strokeWidth,
    strokeScaleEnabled: false,
  };

  let body: ReactNode;
  switch (item.shape) {
    case "rect":
      body = (
        <Rect
          x={0}
          y={0}
          width={w}
          height={h}
          cornerRadius={6}
          fill={fill}
          {...strokeProps}
        />
      );
      break;
    case "ellipse":
      body = (
        <Ellipse
          x={cx}
          y={cy}
          radiusX={w / 2}
          radiusY={h / 2}
          fill={fill}
          {...strokeProps}
        />
      );
      break;
    case "triangle":
      body = (
        <RegularPolygon
          x={cx}
          y={cy}
          sides={3}
          radius={r * 0.92}
          fill={fill}
          {...strokeProps}
        />
      );
      break;
    case "star":
      body = (
        <Star
          x={cx}
          y={cy}
          numPoints={5}
          innerRadius={r * 0.45}
          outerRadius={r * 0.92}
          fill={fill}
          {...strokeProps}
        />
      );
      break;
    case "arrow":
      body = (
        <Arrow
          points={[0, cy, w, cy]}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          pointerLength={12}
          pointerWidth={12}
        />
      );
      break;
    default:
      body = null;
  }

  return (
    <Group
      x={item.x}
      y={item.y}
      draggable
      onDragEnd={handleDragEnd}
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
    >
      {body}
      {selected ? (
        <Rect
          x={-4}
          y={-4}
          width={w + 8}
          height={h + 8}
          stroke="#2563eb"
          strokeWidth={2}
          listening={false}
        />
      ) : null}
    </Group>
  );
}
