import { useSyncExternalStore } from "react";
const subscribe = (fn) => {
  window.addEventListener("kariyerly-theme", fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener("kariyerly-theme", fn);
    window.removeEventListener("storage", fn);
  };
};
export function setTheme(theme) {
  if (!["light", "dark"].includes(theme)) return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  try {
    localStorage.setItem("kariyerly-theme", theme);
  } catch {}
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#151c18" : "#f4f5f3");
  window.dispatchEvent(new Event("kariyerly-theme"));
}
window.addEventListener("storage", (e) => {
  if (e.key === "kariyerly-theme" && ["light", "dark"].includes(e.newValue)) {
    document.documentElement.dataset.theme = e.newValue;
    document.documentElement.style.colorScheme = e.newValue;
    window.dispatchEvent(new Event("kariyerly-theme"));
  }
});
export function useTheme() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme || "light",
    () => "light",
  );
}
