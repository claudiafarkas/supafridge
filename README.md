# Supafridge

A shared fridge door. Drag the notes, draw on the whiteboard, take a selfie for the frame, shoot a three-photo strip, and keep a reminder list. Everyone looking at the same Supabase project sees the same door.

Three looks live on the door: modern, old school, and futuristic. The choice is saved with everything else.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open the URL Next prints. Without keys, the door still works on that one screen. With keys, it syncs.

## Supabase

1. Create a project named `supafridge`. Leave **Enable Data API** on. Leave automatic API grants and automatic RLS off. This repo’s SQL turns those on for the fridge tables only.
2. In the SQL editor, run [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql), then [`supabase/migrations/002_contents.sql`](supabase/migrations/002_contents.sql). That creates the tables, the photo bucket, the shelves inside the fridge, and realtime.
3. In **Project Settings → API**, copy the project URL and the anon (or publishable) key into `.env.local`.

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Restart `npm run dev`.

The anon key can read and write the fridge tables. That is what makes the door shared. Do not point this app at a database that holds private data.

## What is on the door

- **Style switch** saves `modern`, `oldschool`, or `futuristic` on `fridge_room`.
- **Whiteboard** strokes go to `fridge_strokes`.
- **Frame** and **photo strip** upload JPEGs to the `fridge-photos` bucket and record them on `fridge_photos`.
- **Reminders** are rows on `fridge_todos`.
- **Notes** and every magnet’s position are rows on `fridge_items`.
- **Inside the fridge**, each thing on a shelf is a row on `fridge_contents`.
