const KEY = "journey-theme";

function storedTheme() {
  try {
    const value = localStorage.getItem(KEY);
    if (value === "light" || value === "dark") return value;
  } catch {
    return null;
  }
  return null;
}

export function preferredTheme() {
  return storedTheme() || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

export function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function syncToggle(theme) {
  const toggle = document.getElementById("theme-toggle");
  if (!toggle) return;
  const dark = theme === "dark";
  toggle.setAttribute("aria-pressed", dark ? "true" : "false");
  toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  toggle.title = dark ? "Switch to light theme" : "Switch to dark theme";
}

export function applyTheme(theme, persist) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute("content", next === "dark" ? "#0a0c08" : "#fbf7f2");
  const colorScheme = document.querySelector('meta[name="color-scheme"]');
  if (colorScheme) colorScheme.setAttribute("content", next);
  if (persist) {
    try { localStorage.setItem(KEY, next); } catch { /* private mode */ }
  }
  syncToggle(next);
  window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: next } }));
}

export function initTheme() {
  applyTheme(document.documentElement.dataset.theme || preferredTheme(), false);
  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
    if (storedTheme()) return;
    applyTheme(event.matches ? "dark" : "light", false);
  });
}
