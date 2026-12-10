"use client";

import { useRef, useState } from "react";
import { MARKER_COLORS, type FridgeItem, type FridgeStyle, type Photo, type Stroke, type Todo } from "@/lib/types";

type DragHandlers = {
  onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: React.PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: React.PointerEvent<HTMLElement>) => void;
};

function Grab({
  label,
  className,
  drag,
}: {
  label: string;
  className?: string;
  drag: DragHandlers;
}) {
  return (
    <div
      className={className ? `grab ${className}` : "grab"}
      aria-label={label}
      onPointerDown={drag.onPointerDown}
      onPointerMove={drag.onPointerMove}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerUp}
    >
      <span className="pin-dot" />
      <span>{label}</span>
    </div>
  );
}

export function StickyNote({
  item,
  drag,
  onEditStart,
  onText,
  onSave,
  onDelete,
}: {
  item: FridgeItem;
  drag: DragHandlers;
  onEditStart: () => void;
  onText: (text: string) => void;
  onSave: (text: string) => void;
  onDelete: () => void;
}) {
  return (
    <article
      className={`magnet note note-${item.payload.color ?? "lemon"}`}
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        zIndex: item.z_index,
        transform: `rotate(${item.rotation}deg)`,
      }}
    >
      <Grab label="Note" className="grab-note" drag={drag} />
      <button type="button" className="note-x" aria-label="Peel off note" onClick={onDelete}>
        ×
      </button>
      <textarea
        value={item.payload.text ?? ""}
        aria-label="Sticky note"
        onFocus={onEditStart}
        onChange={(event) => onText(event.target.value)}
        onBlur={(event) => onSave(event.target.value)}
      />
    </article>
  );
}

export function Whiteboard({
  item,
  strokes,
  style,
  drag,
  onStroke,
  onClear,
}: {
  item: FridgeItem;
  strokes: Stroke[];
  style: FridgeStyle;
  drag: DragHandlers;
  onStroke: (stroke: Omit<Stroke, "id">) => void;
  onClear: () => void;
}) {
  const boardRef = useRef<HTMLDivElement>(null);
  const drawing = useRef<{ x: number; y: number }[] | null>(null);
  const [draft, setDraft] = useState<{ x: number; y: number }[] | null>(null);
  const [color, setColor] = useState(style === "futuristic" ? "#67e8f9" : "#1c1917");

  function point(event: React.PointerEvent) {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    };
  }

  function start(event: React.PointerEvent<HTMLDivElement>) {
    const next = point(event);
    if (!next) return;
    drawing.current = [next];
    setDraft([next]);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture can fail for a synthetic pointer. The stroke still records.
    }
  }

  function move(event: React.PointerEvent<HTMLDivElement>) {
    if (!drawing.current) return;
    const next = point(event);
    if (!next) return;
    const last = drawing.current[drawing.current.length - 1];
    if (last && Math.hypot(next.x - last.x, next.y - last.y) < 0.35) return;
    drawing.current = [...drawing.current, next];
    setDraft(drawing.current);
  }

  function end() {
    const points = drawing.current;
    drawing.current = null;
    setDraft(null);
    if (!points || points.length < 2) return;
    onStroke({ color, width: style === "futuristic" ? 1.5 : 2.3, points });
  }

  const visible = draft ? [...strokes, { id: "draft", color, width: 2.3, points: draft }] : strokes;

  return (
    <article
      className="magnet whiteboard"
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        zIndex: item.z_index,
        transform: `rotate(${item.rotation}deg)`,
      }}
    >
      <Grab label="Whiteboard" drag={drag} />
      <div
        className="board"
        role="application"
        aria-label="Drawing board"
        ref={boardRef}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {visible.map((stroke) => (
            <polyline
              key={stroke.id}
              points={stroke.points.map((spot) => `${spot.x},${spot.y}`).join(" ")}
              stroke={stroke.color}
              strokeWidth={stroke.width}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {strokes.length === 0 && !draft ? <p className="board-hint">Draw something unwise.</p> : null}
      </div>
      <div className="board-tools">
        {MARKER_COLORS.map((swatch) => (
          <button
            key={swatch}
            type="button"
            className={swatch === color ? "swatch is-on" : "swatch"}
            style={{ background: swatch }}
            aria-label={`Marker ${swatch}`}
            onClick={() => setColor(swatch)}
          />
        ))}
        <button type="button" className="wipe" onClick={onClear}>
          Wipe
        </button>
      </div>
    </article>
  );
}

export function PhotoFrame({
  item,
  photo,
  drag,
  onOpen,
}: {
  item: FridgeItem;
  photo?: Photo;
  drag: DragHandlers;
  onOpen: () => void;
}) {
  return (
    <article
      className="magnet frame"
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        zIndex: item.z_index,
        transform: `rotate(${item.rotation}deg)`,
      }}
    >
      <Grab label="Frame" className="grab-slim" drag={drag} />
      <button type="button" className="frame-face" onClick={onOpen}>
        {photo ? <img src={photo.url} alt="Selfie on the fridge" /> : <span>Tap for a selfie</span>}
      </button>
    </article>
  );
}

export function PhotoStrip({
  item,
  photos,
  drag,
  onOpen,
}: {
  item: FridgeItem;
  photos: Photo[];
  drag: DragHandlers;
  onOpen: () => void;
}) {
  const slots = [0, 1, 2].map((slot) => photos.find((photo) => photo.slot === slot));
  return (
    <article
      className="magnet strip"
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        zIndex: item.z_index,
        transform: `rotate(${item.rotation}deg)`,
      }}
    >
      <Grab label="Strip" className="grab-tape" drag={drag} />
      <button type="button" className="strip-body" onClick={onOpen}>
        {slots.map((photo, index) => (
          <span key={index} className="strip-slot">
            {photo ? <img src={photo.url} alt="" /> : <span>{index + 1}</span>}
          </span>
        ))}
        <span className="strip-caption">SUPA</span>
      </button>
    </article>
  );
}

export function TodoList({
  item,
  todos,
  drag,
  onAdd,
  onToggle,
  onDelete,
}: {
  item: FridgeItem;
  todos: Todo[];
  drag: DragHandlers;
  onAdd: (text: string) => void;
  onToggle: (id: string, done: boolean) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState("");

  function submit() {
    onAdd(draft);
    setDraft("");
  }

  return (
    <article
      className="magnet todo"
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        zIndex: item.z_index,
        transform: `rotate(${item.rotation}deg)`,
      }}
    >
      <Grab label="Reminders" drag={drag} />
      <ul>
        {todos.length === 0 ? <li className="todo-empty">Nothing rotting yet.</li> : null}
        {todos.map((todo) => (
          <li key={todo.id} className={todo.done ? "is-done" : ""}>
            <label>
              <input
                type="checkbox"
                checked={todo.done}
                onChange={(event) => onToggle(todo.id, event.target.checked)}
              />
              <span>{todo.text}</span>
            </label>
            <button type="button" aria-label={`Remove ${todo.text}`} onClick={() => onDelete(todo.id)}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          value={draft}
          placeholder="Add a reminder"
          aria-label="Add a reminder"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit">Add</button>
      </form>
    </article>
  );
}
