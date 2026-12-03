import data from "@/data/spottings.json";
import { getSupabase } from "@/lib/supabase";

export const CATEGORIES = data.categories;

export function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) || null;
}

// { spottingId: { c: lastResultBool, n: tries } }
export async function loadSummary() {
  const { data: s, error } = await getSupabase().rpc("spotting_summary");
  if (error) throw new Error(error.message);
  return s || {};
}

export function categoryStats(cat, summary) {
  let seen = 0;
  let right = 0;
  for (const it of cat.items) {
    const r = summary[it.id];
    if (r) {
      seen += 1;
      if (r.c) right += 1;
    }
  }
  return {
    total: cat.items.length,
    seen,
    right,
    acc: seen ? Math.round((100 * right) / seen) : 0,
  };
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
