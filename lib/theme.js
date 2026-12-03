// Theme = light/dark/system + one of 10 accent colours. Stored in localStorage.
export const ACCENTS = [
  { id: "red", name: "Red", color: "#e0544a" },
  { id: "orange", name: "Orange", color: "#e08a2c" },
  { id: "amber", name: "Amber", color: "#e6b030" },
  { id: "lime", name: "Lime", color: "#8fb52a" },
  { id: "green", name: "Green", color: "#34b360" },
  { id: "teal", name: "Teal", color: "#1fb0a0" },
  { id: "cyan", name: "Cyan", color: "#20a8cc" },
  { id: "blue", name: "Blue", color: "#4a8df0" },
  { id: "purple", name: "Purple", color: "#a37be8" },
  { id: "pink", name: "Pink", color: "#e0589c" },
];

export function getTheme() {
  try {
    return {
      mode: localStorage.getItem("theme") || "system",
      accent: localStorage.getItem("accent") || "red",
    };
  } catch {
    return { mode: "system", accent: "red" };
  }
}

export function resolveMode(mode) {
  if (mode === "light" || mode === "dark") return mode;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function applyTheme({ mode, accent }) {
  const el = document.documentElement;
  el.dataset.theme = resolveMode(mode);
  el.dataset.accent = accent;
}

export function saveTheme(next) {
  const cur = getTheme();
  const merged = { ...cur, ...next };
  try {
    localStorage.setItem("theme", merged.mode);
    localStorage.setItem("accent", merged.accent);
  } catch {}
  applyTheme(merged);
  return merged;
}
