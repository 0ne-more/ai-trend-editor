"use client";

import { useCallback, useSyncExternalStore } from "react";

/** CSS 미디어 쿼리 일치 여부. 서버 렌더링에서는 false로 본다. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const usePrefersReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
export const useIsCoarsePointer = () => useMediaQuery("(pointer: coarse)");
