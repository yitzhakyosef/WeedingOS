"use client";

import { useEffect, useRef, useState } from "react";
import type { Direction } from "../../lib/maze";

type VirtualJoystickProps = {
  disabled?: boolean;
  onMove: (direction: Direction) => void;
};

export function VirtualJoystick({
  disabled = false,
  onMove,
}: VirtualJoystickProps) {
  const [direction, setDirection] = useState<Direction | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!direction || disabled) return;
    onMove(direction);
    const interval = window.setInterval(() => onMove(direction), 260);
    return () => window.clearInterval(interval);
  }, [direction, disabled, onMove]);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clientX - (rect.left + rect.width / 2);
    const y = clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(x, y);
    const max = rect.width * 0.27;
    const scale = length > max ? max / length : 1;
    setOffset({ x: x * scale, y: y * scale });

    if (length < rect.width * 0.12) {
      setDirection(null);
    } else if (Math.abs(x) > Math.abs(y)) {
      setDirection(x > 0 ? "east" : "west");
    } else {
      setDirection(y > 0 ? "south" : "north");
    }
  };

  const release = () => {
    setDirection(null);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={padRef}
      className="joystick"
      role="group"
      aria-label="Virtual joystick"
      onPointerDown={(event) => {
        if (disabled) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        updateFromPointer(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (
          disabled ||
          !event.currentTarget.hasPointerCapture(event.pointerId)
        ) {
          return;
        }
        updateFromPointer(event.clientX, event.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <button
        type="button"
        className={`joyHit joyNorth ${direction === "north" ? "active" : ""}`}
        aria-label="Move forward"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onMove("north")}
        disabled={disabled}
      >
        ↑
      </button>
      <button
        type="button"
        className={`joyHit joyEast ${direction === "east" ? "active" : ""}`}
        aria-label="Move right"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onMove("east")}
        disabled={disabled}
      >
        →
      </button>
      <button
        type="button"
        className={`joyHit joySouth ${direction === "south" ? "active" : ""}`}
        aria-label="Move backward"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onMove("south")}
        disabled={disabled}
      >
        ↓
      </button>
      <button
        type="button"
        className={`joyHit joyWest ${direction === "west" ? "active" : ""}`}
        aria-label="Move left"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onMove("west")}
        disabled={disabled}
      >
        ←
      </button>
      <span
        className="joyKnob"
        aria-hidden="true"
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      />
    </div>
  );
}
