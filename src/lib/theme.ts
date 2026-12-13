export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

export const THEME_STORAGE_KEY = "droppershub.theme";

export function parsePreference(raw: string | null): ThemePreference {
  return raw === "light" || raw === "dark" ? raw : "system";
}

export function resolveTheme(pref: ThemePreference, systemDark: boolean): Theme {
  if (pref === "light" || pref === "dark") return pref;
  return systemDark ? "dark" : "light";
}

/**
 * Runs in <head> before first paint so the page never flashes the wrong
 * theme. It must stay dependency-free and must never throw (storage can be
 * blocked), so it is a string, not an import.
 */
export const THEME_INIT_SCRIPT = `(function(){try{
var p=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
var d=window.matchMedia("(prefers-color-scheme: dark)").matches;
var t=(p==="light"||p==="dark")?p:(d?"dark":"light");
var e=document.documentElement;e.dataset.theme=t;e.style.colorScheme=t;
}catch(e){}})();`;
