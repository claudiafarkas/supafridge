export const FRIDGE_STYLES = ["modern", "oldschool", "futuristic"] as const;

export type FridgeStyle = (typeof FRIDGE_STYLES)[number];

export type ItemKind = "note" | "whiteboard" | "frame" | "strip" | "todo";

export type NotePayload = {
  text?: string;
  color?: "lemon" | "pink" | "sky" | "mint";
};

export type FridgeItem = {
  id: string;
  kind: ItemKind;
  x: number;
  y: number;
  rotation: number;
  z_index: number;
  payload: NotePayload;
};

export type Todo = {
  id: string;
  text: string;
  done: boolean;
  position: number;
};

export type Photo = {
  id: string;
  kind: "frame" | "strip";
  slot: number;
  url: string;
  path?: string;
};

export type Stroke = {
  id: string;
  color: string;
  width: number;
  points: { x: number; y: number }[];
};

export type FridgeContent = {
  id: string;
  name: string;
  shelf: number;
  emoji: string;
};

export const FOOD_EMOJIS = ["🥛", "🧀", "🥒", "🍇", "🥚", "🍕", "🍰", "🥕", "🍾", "🥡", "🍋", "🧈"] as const;

export const MARKER_COLORS = ["#1c1917", "#e11d48", "#2563eb", "#16a34a", "#67e8f9"] as const;
