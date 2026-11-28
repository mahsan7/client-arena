"use client";

import { useSyncExternalStore } from "react";

const KEY = "ca_mock";
const listeners = new Set<() => void>();

/** Mock responses are opt-in: disabled unless the user has switched them on. */
export function getMockMode(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setMockMode(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useMockMode(): boolean {
  return useSyncExternalStore(subscribe, getMockMode, () => false);
}
