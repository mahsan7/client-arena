"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/themeScript";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();
const MEDIA = "(prefers-color-scheme: light)";

function stored(): Theme | null {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  listeners.forEach((l) => l());
}

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage unavailable */
  }
  apply(theme);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const media = window.matchMedia(MEDIA);
  const onSystem = () => {
    if (!stored()) apply(media.matches ? "light" : "dark");
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_KEY) apply(stored() ?? (media.matches ? "light" : "dark"));
  };
  media.addEventListener("change", onSystem);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    media.removeEventListener("change", onSystem);
    window.removeEventListener("storage", onStorage);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => "dark");
}
