"use client";

import { useRef, useState } from "react";
import { Booth, requestCamera } from "@/components/booth";
import { FridgeInside } from "@/components/inside";
import { PhotoFrame, PhotoStrip, StickyNote, TodoList, Whiteboard } from "@/components/widgets";
import { useFridge } from "@/lib/use-fridge";
import type { FridgeItem, FridgeStyle } from "@/lib/types";

const STYLES: { id: FridgeStyle; label: string }[] = [
  { id: "modern", label: "Modern" },
  { id: "oldschool", label: "Smeg" },
  { id: "futuristic", label: "Futuristic" },
];

const TAGLINE: Record<FridgeStyle, string> = {
  modern: "A very clean place to forget the leftovers.",
  oldschool: "Pastel, rounded, and a little judgmental.",
  futuristic: "Cold storage for warm takes.",
};

const WIDTH: Record<FridgeItem["kind"], number> = {
  note: 26,
  whiteboard: 54,
  frame: 32,
  strip: 24,
  todo: 48,
};

const HEIGHT: Record<FridgeItem["kind"], number> = {
  note: 16,
  whiteboard: 36,
  frame: 28,
  strip: 42,
  todo: 34,
};

export function FridgeApp() {
  const fridge = useFridge();
  const doorRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; x: number; y: number; z: number } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [booth, setBooth] = useState<"frame" | "strip" | null>(null);
  const [cameraRequest, setCameraRequest] = useState<Promise<MediaStream> | null>(null);
  const [open, setOpen] = useState(false);

  function pointerPercent(event: React.PointerEvent) {
    const rect = doorRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    };
  }

  function handlers(item: FridgeItem) {
    return {
      onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
        if (open) return;
        const point = pointerPercent(event);
        const z = Math.max(...fridge.items.map((entry) => entry.z_index)) + 1;
        drag.current = { id: item.id, dx: point.x - item.x, dy: point.y - item.y, x: item.x, y: item.y, z };
        fridge.dragId.current = item.id;
        setDraggingId(item.id);
        event.currentTarget.setPointerCapture(event.pointerId);
        fridge.placeItem(item.id, item.x, item.y, z);
      },
      onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
        if (drag.current?.id !== item.id) return;
        const point = pointerPercent(event);
        const x = clamp(point.x - drag.current.dx, 1, 100 - WIDTH[item.kind] - 7);
        const y = clamp(point.y - drag.current.dy, 1, 100 - HEIGHT[item.kind] - 2);
        drag.current.x = x;
        drag.current.y = y;
        fridge.placeItem(item.id, x, y, drag.current.z);
      },
      onPointerUp: () => {
        const current = drag.current;
        if (!current || current.id !== item.id) return;
        drag.current = null;
        fridge.dragId.current = null;
        setDraggingId(null);
        void fridge.commitItem(current.id, current.x, current.y, current.z);
      },
    };
  }

  function openBooth(mode: "frame" | "strip") {
    setCameraRequest(requestCamera());
    setBooth(mode);
  }

  const framePhoto = fridge.photos.filter((photo) => photo.kind === "frame").at(-1);
  const stripPhotos = fridge.photos.filter((photo) => photo.kind === "strip");

  return (
    <div className="kitchen" data-style={fridge.style}>
      <header className="topbar">
        <div className="brand">
          <p className="wordmark">Supafridge</p>
          <p className="tagline">{TAGLINE[fridge.style]}</p>
        </div>
        <div className="style-switch" role="radiogroup" aria-label="Fridge style">
          {STYLES.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={fridge.style === option.id}
              className={fridge.style === option.id ? "is-on" : ""}
              onClick={() => void fridge.setStyle(option.id)}
            >
              <span className={`mini mini-${option.id}`} aria-hidden="true" />
              {option.label}
            </button>
          ))}
        </div>
        <div className="top-actions">
          <button type="button" className="stick" aria-pressed={open} onClick={() => setOpen((value) => !value)}>
            {open ? "Close the door" : "Open the fridge"}
          </button>
          <button type="button" className="stick" onClick={() => void fridge.addNote()}>
            Stick a note
          </button>
          <p className={`live ${fridge.configured ? (fridge.live ? "is-live" : "") : ""}`}>
            {fridge.configured ? (fridge.live ? "Live" : fridge.ready ? "Saved here" : "Connecting") : "This screen only"}
          </p>
        </div>
      </header>

      <main className="stage">
        <div className={`fridge ${open ? "is-open" : ""} ${draggingId ? "is-dragging" : ""}`}>
          <div className="cabinet">
            <FridgeInside
              contents={fridge.contents}
              onAdd={(name, emoji, shelf) => void fridge.addContent(name, emoji, shelf)}
              onRemove={(id) => void fridge.removeContent(id)}
            />
            <div className="door" ref={doorRef}>
            <div className="shine" />
            <div className="handle" />
            <p className="badge">{fridge.style === "futuristic" ? "UNIT 09" : fridge.style === "oldschool" ? "SUPA" : "NO FROST"}</p>
            {fridge.items
              .slice()
              .sort((a, b) => a.z_index - b.z_index)
              .map((item) => {
                const drag = handlers(item);
                if (item.kind === "note") {
                  return (
                    <StickyNote
                      key={item.id}
                      item={item}
                      drag={drag}
                      onEditStart={() => fridge.beginEdit(item.id)}
                      onText={(text) => fridge.setNoteText(item.id, text)}
                      onSave={(text) => void fridge.saveNote(item.id, text)}
                      onDelete={() => void fridge.deleteNote(item.id)}
                    />
                  );
                }
                if (item.kind === "whiteboard") {
                  return (
                    <Whiteboard
                      key={item.id}
                      item={item}
                      strokes={fridge.strokes}
                      style={fridge.style}
                      drag={drag}
                      onStroke={(stroke) => void fridge.addStroke(stroke)}
                      onClear={() => void fridge.clearStrokes()}
                    />
                  );
                }
                if (item.kind === "frame") {
                  return (
                    <PhotoFrame
                      key={item.id}
                      item={item}
                      photo={framePhoto}
                      style={fridge.style}
                      drag={drag}
                      onOpen={() => openBooth("frame")}
                    />
                  );
                }
                if (item.kind === "strip") {
                  return (
                    <PhotoStrip
                      key={item.id}
                      item={item}
                      photos={stripPhotos}
                      style={fridge.style}
                      drag={drag}
                      onOpen={() => openBooth("strip")}
                    />
                  );
                }
                return (
                  <TodoList
                    key={item.id}
                    item={item}
                    todos={fridge.todos}
                    style={fridge.style}
                    drag={drag}
                    onAdd={(text) => void fridge.addTodo(text)}
                    onToggle={(id, done) => void fridge.toggleTodo(id, done)}
                    onDelete={(id) => void fridge.deleteTodo(id)}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {!fridge.configured ? (
        <p className="status-banner">
          This door stays on this screen until you add Supabase keys. The setup is in the README.
        </p>
      ) : null}
      {fridge.error ? <p className="status-banner is-error">{fridge.error}</p> : null}

      {booth && cameraRequest ? (
        <Booth
          mode={booth}
          cameraRequest={cameraRequest}
          onRetry={() => setCameraRequest(requestCamera())}
          onClose={() => {
            setBooth(null);
            setCameraRequest(null);
          }}
          onSave={async (blobs) => {
            await fridge.savePhotos(booth, blobs);
          }}
        />
      ) : null}
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
