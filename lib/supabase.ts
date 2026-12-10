import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key || url.includes("YOUR_PROJECT") || key.includes("your-anon")) {
    client = null;
    return client;
  }
  client = createClient(url, key);
  return client;
}

export function publicPhotoUrl(path: string): string {
  const supabase = getSupabase();
  if (!supabase) return "";
  return supabase.storage.from("fridge-photos").getPublicUrl(path).data.publicUrl;
}
