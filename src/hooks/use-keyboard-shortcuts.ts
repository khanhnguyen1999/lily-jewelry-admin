"use client";

import { useEffect } from "react";

type ShortcutMap = Record<string, (e: KeyboardEvent) => void>;

/**
 * Global keyboard shortcuts. Keys use the form "mod+s", "/", "n", "escape".
 * "mod" = Cmd on macOS, Ctrl elsewhere. Plain-letter shortcuts are ignored
 * while typing in inputs/textareas/contenteditable.
 */
export function useKeyboardShortcuts(map: ShortcutMap) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const target = e.target as HTMLElement;
      const typing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      for (const [combo, handler] of Object.entries(map)) {
        const wantsMod = combo.startsWith("mod+");
        const comboKey = wantsMod ? combo.slice(4) : combo;
        if (key !== comboKey) continue;
        if (wantsMod !== mod) continue;
        if (!wantsMod && typing && comboKey !== "escape") continue;
        e.preventDefault();
        handler(e);
        return;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [map]);
}
