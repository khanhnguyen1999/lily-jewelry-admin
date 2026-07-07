"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Autosave a draft object to localStorage (debounced).
 * Returns helpers to load and clear the draft.
 */
export function useDraft<T>(key: string, value: T, enabled: boolean) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), value }));
      } catch {
        // storage full/unavailable — draft is best-effort
      }
    }, 800);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [key, value, enabled]);

  const loadDraft = useCallback((): { savedAt: number; value: T } | null => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [key]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }, [key]);

  return { loadDraft, clearDraft };
}
