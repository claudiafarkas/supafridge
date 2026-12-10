import type { FridgeContent, FridgeItem, Todo } from "./types";

export const SEED_ITEMS: FridgeItem[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    kind: "whiteboard",
    x: 3.5,
    y: 3.5,
    rotation: -0.6,
    z_index: 2,
    payload: {},
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    kind: "frame",
    x: 61,
    y: 4,
    rotation: 1.2,
    z_index: 3,
    payload: {},
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    kind: "strip",
    x: 69,
    y: 34,
    rotation: 2.4,
    z_index: 4,
    payload: {},
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    kind: "todo",
    x: 3.5,
    y: 56,
    rotation: -1,
    z_index: 5,
    payload: {},
  },
  {
    id: "55555555-5555-4555-8555-555555555555",
    kind: "note",
    x: 26,
    y: 9,
    rotation: -4,
    z_index: 6,
    payload: {
      text: "The leftovers labeled MAYBE are from March.",
      color: "lemon",
    },
  },
  {
    id: "66666666-6666-4666-8666-666666666666",
    kind: "note",
    x: 44,
    y: 41,
    rotation: 3,
    z_index: 7,
    payload: {
      text: "Who finished the oat milk and left the evidence.",
      color: "pink",
    },
  },
];

export const SEED_TODOS: Todo[] = [
  {
    id: "77777777-7777-4777-8777-777777777777",
    text: "Buy milk. The real kind.",
    done: false,
    position: 1,
  },
  {
    id: "88888888-8888-4888-8888-888888888888",
    text: "Interrogate the cheese.",
    done: false,
    position: 2,
  },
];

export const NOTE_COLORS = ["lemon", "pink", "sky", "mint"] as const;

export const SEED_CONTENTS: FridgeContent[] = [
  { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1", name: "Oat milk, mostly gone", shelf: 0, emoji: "🥛" },
  { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2", name: "Cheese with a past", shelf: 1, emoji: "🧀" },
  { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3", name: "One heroic pickle", shelf: 1, emoji: "🥒" },
  { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4", name: "A single grape", shelf: 2, emoji: "🍇" },
];
