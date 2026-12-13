"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { THEME_STORAGE_KEY, parsePreference, resolveTheme, type Theme } from "@/lib/theme";

// The theme lives on <html data-theme>, set before paint by the init script.
// That is external state, so the toggle subscribes to it instead of copying it
// into React state.
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function applyTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  emit();
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);

  // With no saved choice, keep following the system as it changes.
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (parsePreference(localStorage.getItem(THEME_STORAGE_KEY)) !== "system") return;
    applyTheme(resolveTheme("system", mq.matches));
  };
  mq.addEventListener("change", onSystem);

  return () => {
    listeners.delete(onChange);
    mq.removeEventListener("change", onSystem);
  };
}

function getSnapshot(): Theme | null {
  const attr = document.documentElement.dataset.theme;
  return attr === "light" || attr === "dark" ? attr : null;
}

// The server cannot know the theme, so it renders no icon and the client
// fills it in; guessing would put the wrong icon in the HTML.
const getServerSnapshot = (): Theme | null => null;

/** Switches day and night and remembers the choice. */
export function ThemeToggle({ className, onDark }: { className?: string; onDark?: boolean }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage blocked: the choice still applies for this visit.
    }
    applyTheme(next);
  }

  const label = theme === "dark" ? "Switch to day mode" : "Switch to night mode";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full transition-colors",
        onDark
          ? "text-onabyss-muted hover:bg-white/10 hover:text-onabyss"
          : "text-ink-muted hover:bg-surface-sunk hover:text-ink",
        className,
      )}
    >
      {theme === "dark" ? (
        <Sun className="size-[18px]" aria-hidden />
      ) : theme === "light" ? (
        <Moon className="size-[18px]" aria-hidden />
      ) : (
        <span className="size-[18px]" aria-hidden />
      )}
    </button>
  );
}
