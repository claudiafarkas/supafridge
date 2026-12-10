"use client";

import { useState } from "react";
import { FOOD_EMOJIS, type FridgeContent } from "@/lib/types";

const SHELVES = [
  { id: 0, label: "Top" },
  { id: 1, label: "Middle" },
  { id: 2, label: "Crisper" },
];

export function FridgeInside({
  contents,
  onAdd,
  onRemove,
}: {
  contents: FridgeContent[];
  onAdd: (name: string, emoji: string, shelf: number) => void;
  onRemove: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState<(typeof FOOD_EMOJIS)[number]>("🥛");
  const [shelf, setShelf] = useState(1);

  return (
    <div className="interior">
      <div className="bulb" aria-hidden="true" />
      {SHELVES.map((row) => {
        const foods = contents.filter((item) => item.shelf === row.id);
        return (
          <section key={row.id} className="shelf" aria-label={row.label}>
            <div className="shelf-items">
              {foods.length === 0 ? <span className="shelf-empty">Empty {row.label.toLowerCase()}</span> : null}
              {foods.map((item) => (
                <button key={item.id} type="button" className="food" onClick={() => onRemove(item.id)}>
                  <span className="food-emoji" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="food-name">{item.name}</span>
                </button>
              ))}
            </div>
            <div className="shelf-board" />
          </section>
        );
      })}
      <form
        className="stash"
        onSubmit={(event) => {
          event.preventDefault();
          onAdd(name, emoji, shelf);
          setName("");
        }}
      >
        <label className="stash-emoji">
          <span className="sr-only">Icon</span>
          <select value={emoji} onChange={(event) => setEmoji(event.target.value as (typeof FOOD_EMOJIS)[number])}>
            {FOOD_EMOJIS.map((icon) => (
              <option key={icon} value={icon}>
                {icon}
              </option>
            ))}
          </select>
        </label>
        <input
          value={name}
          placeholder="Stash something"
          aria-label="What goes in the fridge"
          onChange={(event) => setName(event.target.value)}
        />
        <label className="stash-shelf">
          <span className="sr-only">Shelf</span>
          <select value={shelf} onChange={(event) => setShelf(Number(event.target.value))}>
            {SHELVES.map((row) => (
              <option key={row.id} value={row.id}>
                {row.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Stash</button>
      </form>
    </div>
  );
}
