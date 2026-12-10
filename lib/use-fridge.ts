"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NOTE_COLORS, SEED_CONTENTS, SEED_ITEMS, SEED_TODOS } from "./seed";
import { getSupabase, publicPhotoUrl } from "./supabase";
import type { FridgeContent, FridgeItem, FridgeStyle, NotePayload, Photo, Stroke, Todo } from "./types";

type ItemRow = FridgeItem & { payload: NotePayload | null };
type TodoRow = Todo;
type PhotoRow = { id: string; kind: "frame" | "strip"; slot: number; storage_path: string };
type StrokeRow = Stroke;

function mapItem(row: ItemRow): FridgeItem {
  return {
    id: row.id,
    kind: row.kind,
    x: Number(row.x),
    y: Number(row.y),
    rotation: Number(row.rotation),
    z_index: Number(row.z_index),
    payload: row.payload ?? {},
  };
}

export function useFridge() {
  const supabase = useMemo(() => getSupabase(), []);
  const [style, setStyleState] = useState<FridgeStyle>("modern");
  const [items, setItems] = useState<FridgeItem[]>(SEED_ITEMS);
  const [todos, setTodos] = useState<Todo[]>(supabase ? [] : SEED_TODOS);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [contents, setContents] = useState<FridgeContent[]>(supabase ? [] : SEED_CONTENTS);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(!supabase);
  const [error, setError] = useState<string | null>(null);
  const dragId = useRef<string | null>(null);
  const editingId = useRef<string | null>(null);
  const reloadTimer = useRef<number | null>(null);
  const stocked = useRef(false);

  const loadAll = useCallback(async () => {
    if (!supabase) return;
    const [room, itemRes, todoRes, photoRes, strokeRes, contentRes] = await Promise.all([
      supabase.from("fridge_room").select("style").eq("id", 1).maybeSingle(),
      supabase.from("fridge_items").select("*"),
      supabase.from("fridge_todos").select("*").order("position", { ascending: true }),
      supabase.from("fridge_photos").select("*").order("slot", { ascending: true }),
      supabase.from("fridge_strokes").select("*").order("created_at", { ascending: true }),
      supabase.from("fridge_contents").select("*").order("created_at", { ascending: true }),
    ]);
    const firstError =
      room.error || itemRes.error || todoRes.error || photoRes.error || strokeRes.error;
    if (firstError) {
      setError(firstError.message);
      setReady(true);
      return;
    }

    let nextItems = ((itemRes.data ?? []) as ItemRow[]).map(mapItem);
    let nextTodos = (todoRes.data ?? []) as TodoRow[];
    if (nextItems.length === 0) {
      const seededItems = await supabase.from("fridge_items").upsert(SEED_ITEMS, {
        onConflict: "id",
        ignoreDuplicates: true,
      });
      const seededTodos = await supabase.from("fridge_todos").upsert(SEED_TODOS, {
        onConflict: "id",
        ignoreDuplicates: true,
      });
      if (seededItems.error) setError(seededItems.error.message);
      else nextItems = SEED_ITEMS;
      if (!seededTodos.error) nextTodos = SEED_TODOS;
    }

    if (!room.data) {
      await supabase.from("fridge_room").insert({ id: 1, style: "modern" });
    }

    setError(null);
    if (room.data?.style === "modern" || room.data?.style === "oldschool" || room.data?.style === "futuristic") {
      setStyleState(room.data.style);
    }
    setItems((prev) =>
      nextItems.map((item) => {
        if (item.id === dragId.current) {
          const local = prev.find((entry) => entry.id === item.id);
          return local ? { ...item, x: local.x, y: local.y, z_index: local.z_index } : item;
        }
        if (item.id === editingId.current) {
          const local = prev.find((entry) => entry.id === item.id);
          return local ? { ...item, payload: local.payload } : item;
        }
        return item;
      }),
    );
    setTodos(nextTodos);
    setPhotos(
      ((photoRes.data ?? []) as PhotoRow[]).map((row) => ({
        id: row.id,
        kind: row.kind,
        slot: row.slot,
        path: row.storage_path,
        url: publicPhotoUrl(row.storage_path),
      })),
    );
    setStrokes((strokeRes.data ?? []) as StrokeRow[]);
    if (contentRes.error) {
      if (!stocked.current) setContents(SEED_CONTENTS);
    } else {
      let nextContents = (contentRes.data ?? []) as FridgeContent[];
      if (!stocked.current && nextContents.length === 0) {
        const seeded = await supabase.from("fridge_contents").upsert(SEED_CONTENTS, {
          onConflict: "id",
          ignoreDuplicates: true,
        });
        if (!seeded.error) nextContents = SEED_CONTENTS;
      }
      setContents(nextContents.map((row) => ({ ...row, shelf: Number(row.shelf) })));
    }
    stocked.current = true;
    setReady(true);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    const timer = window.setTimeout(() => {
      void loadAll();
    }, 0);
    const channel = supabase
      .channel("supafridge")
      .on("postgres_changes", { event: "*", schema: "public", table: "fridge_room" }, () => schedule())
      .on("postgres_changes", { event: "*", schema: "public", table: "fridge_items" }, () => schedule())
      .on("postgres_changes", { event: "*", schema: "public", table: "fridge_todos" }, () => schedule())
      .on("postgres_changes", { event: "*", schema: "public", table: "fridge_photos" }, () => schedule())
      .on("postgres_changes", { event: "*", schema: "public", table: "fridge_strokes" }, () => schedule())
      .on("postgres_changes", { event: "*", schema: "public", table: "fridge_contents" }, () => schedule())
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    function schedule() {
      if (reloadTimer.current) window.clearTimeout(reloadTimer.current);
      reloadTimer.current = window.setTimeout(() => {
        void loadAll();
      }, 180);
    }

    return () => {
      window.clearTimeout(timer);
      if (reloadTimer.current) window.clearTimeout(reloadTimer.current);
      void supabase.removeChannel(channel);
    };
  }, [loadAll, supabase]);

  async function setStyle(next: FridgeStyle) {
    setStyleState(next);
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from("fridge_room")
      .upsert({ id: 1, style: next, updated_at: new Date().toISOString() });
    if (updateError) setError(updateError.message);
  }

  function placeItem(id: string, x: number, y: number, z_index: number) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, x, y, z_index } : item)));
  }

  async function commitItem(id: string, x: number, y: number, z_index: number) {
    placeItem(id, x, y, z_index);
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from("fridge_items")
      .update({ x, y, z_index, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (updateError) setError(updateError.message);
  }

  function beginEdit(id: string) {
    editingId.current = id;
  }

  function setNoteText(id: string, text: string) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, payload: { ...item.payload, text } } : item)),
    );
  }

  async function saveNote(id: string, text: string) {
    editingId.current = null;
    setNoteText(id, text);
    if (!supabase) return;
    const item = items.find((entry) => entry.id === id);
    const payload: NotePayload = { ...(item?.payload ?? {}), text };
    const { error: updateError } = await supabase
      .from("fridge_items")
      .update({ payload, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (updateError) setError(updateError.message);
  }

  async function addNote() {
    const color = NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)];
    const z_index = Math.max(0, ...items.map((item) => item.z_index)) + 1;
    const draft: FridgeItem = {
      id: crypto.randomUUID(),
      kind: "note",
      x: 16 + Math.random() * 28,
      y: 28 + Math.random() * 22,
      rotation: -7 + Math.random() * 14,
      z_index,
      payload: { text: "Write something suspicious.", color },
    };
    setItems((prev) => [...prev, draft]);
    if (!supabase) return;
    const { error: insertError } = await supabase.from("fridge_items").insert({
      id: draft.id,
      kind: draft.kind,
      x: draft.x,
      y: draft.y,
      rotation: draft.rotation,
      z_index: draft.z_index,
      payload: draft.payload,
    });
    if (insertError) setError(insertError.message);
  }

  async function deleteNote(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (!supabase) return;
    const { error: deleteError } = await supabase.from("fridge_items").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
  }

  async function addTodo(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const position = Math.max(0, ...todos.map((todo) => todo.position)) + 1;
    const draft: Todo = { id: crypto.randomUUID(), text: trimmed, done: false, position };
    setTodos((prev) => [...prev, draft]);
    if (!supabase) return;
    const { error: insertError } = await supabase.from("fridge_todos").insert({
      id: draft.id,
      text: draft.text,
      done: false,
      position,
    });
    if (insertError) setError(insertError.message);
  }

  async function toggleTodo(id: string, done: boolean) {
    setTodos((prev) => prev.map((todo) => (todo.id === id ? { ...todo, done } : todo)));
    if (!supabase) return;
    const { error: updateError } = await supabase.from("fridge_todos").update({ done }).eq("id", id);
    if (updateError) setError(updateError.message);
  }

  async function deleteTodo(id: string) {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
    if (!supabase) return;
    const { error: deleteError } = await supabase.from("fridge_todos").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
  }

  async function addStroke(stroke: Omit<Stroke, "id">) {
    const draft: Stroke = { ...stroke, id: crypto.randomUUID() };
    setStrokes((prev) => [...prev, draft]);
    if (!supabase) return;
    const { data, error: insertError } = await supabase
      .from("fridge_strokes")
      .insert({ color: stroke.color, width: stroke.width, points: stroke.points })
      .select("id")
      .single();
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setStrokes((prev) => prev.map((entry) => (entry.id === draft.id ? { ...entry, id: data.id } : entry)));
  }

  async function clearStrokes() {
    setStrokes([]);
    if (!supabase) return;
    const { error: deleteError } = await supabase
      .from("fridge_strokes")
      .delete()
      .gte("created_at", "1970-01-01");
    if (deleteError) setError(deleteError.message);
  }

  async function addContent(name: string, emoji: string, shelf: number) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const draft: FridgeContent = { id: crypto.randomUUID(), name: trimmed, emoji, shelf };
    setContents((prev) => [...prev, draft]);
    if (!supabase) return;
    const { error: insertError } = await supabase.from("fridge_contents").insert(draft);
    if (insertError) setError(insertError.message);
  }

  async function removeContent(id: string) {
    setContents((prev) => prev.filter((item) => item.id !== id));
    if (!supabase) return;
    const { error: deleteError } = await supabase.from("fridge_contents").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
  }

  async function savePhotos(kind: "frame" | "strip", blobs: Blob[]) {
    if (!supabase) {
      setPhotos((prev) => {
        for (const photo of prev) {
          if (photo.kind === kind && photo.url.startsWith("blob:")) URL.revokeObjectURL(photo.url);
        }
        const kept = prev.filter((photo) => photo.kind !== kind);
        const added = blobs.map((blob, slot) => ({
          id: crypto.randomUUID(),
          kind,
          slot,
          url: URL.createObjectURL(blob),
        }));
        return [...kept, ...added];
      });
      return;
    }

    const uploaded: { slot: number; path: string }[] = [];
    for (let slot = 0; slot < blobs.length; slot += 1) {
      const path = `${kind}/${crypto.randomUUID()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from("fridge-photos")
        .upload(path, blobs[slot], { contentType: "image/jpeg", upsert: false });
      if (uploadError) {
        setError(uploadError.message);
        return;
      }
      uploaded.push({ slot, path });
    }

    const existing = await supabase.from("fridge_photos").select("id, storage_path").eq("kind", kind);
    const inserted = await supabase.from("fridge_photos").insert(
      uploaded.map((file) => ({ kind, slot: file.slot, storage_path: file.path })),
    );
    if (inserted.error) {
      setError(inserted.error.message);
      return;
    }
    const previous = (existing.data ?? []) as { id: string; storage_path: string }[];
    if (previous.length > 0) {
      await supabase.from("fridge_photos").delete().in(
        "id",
        previous.map((row) => row.id),
      );
      await supabase.storage.from("fridge-photos").remove(previous.map((row) => row.storage_path));
    }
    await loadAll();
  }

  return {
    configured: Boolean(supabase),
    ready,
    live,
    error,
    style,
    items,
    todos,
    photos,
    strokes,
    contents,
    dragId,
    setStyle,
    placeItem,
    commitItem,
    beginEdit,
    setNoteText,
    saveNote,
    addNote,
    deleteNote,
    addTodo,
    toggleTodo,
    deleteTodo,
    addStroke,
    clearStrokes,
    addContent,
    removeContent,
    savePhotos,
  };
}
