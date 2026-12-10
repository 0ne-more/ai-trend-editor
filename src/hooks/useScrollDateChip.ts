"use client";

// 사용자가 직접 스크롤할 때 화면 위쪽 첫 메시지의 날짜를 우측 작은 칩으로 보여 주고,
// 멈춘 뒤 0.8초가 지나면 숨긴다. 자동 스크롤에는 반응하지 않는다.
import { useCallback, useEffect, useRef, useState } from "react";
import { formatScrollChip } from "@/lib/time/kst";

export const SCROLL_CHIP_HIDE_MS = 800;
// 자동 스크롤 직후 무시할 시간. 부드러운 스크롤은 더 오래 이어지므로 길게 잡는다.
const PROGRAMMATIC_GRACE_MS = { auto: 400, smooth: 1200 } as const;

function firstVisibleIso(container: HTMLElement, topInset: number): string | null {
  const top = container.getBoundingClientRect().top + topInset;
  const rows = container.querySelectorAll<HTMLElement>("[data-message-iso]");
  const visible = Array.from(rows).find((row) => row.getBoundingClientRect().bottom > top);
  return visible?.dataset.messageIso ?? null;
}

export function useScrollDateChip(scrollRef: React.RefObject<HTMLElement | null>, topInset: number) {
  const [label, setLabel] = useState<string | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const ignoreUntil = useRef(0);

  const markProgrammatic = useCallback((behavior: ScrollBehavior = "auto") => {
    const grace = behavior === "smooth" ? PROGRAMMATIC_GRACE_MS.smooth : PROGRAMMATIC_GRACE_MS.auto;
    ignoreUntil.current = Date.now() + grace;
    setLabel(null);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || Date.now() < ignoreUntil.current) return;
    if (el.scrollHeight <= el.clientHeight) return;
    const iso = firstVisibleIso(el, topInset);
    if (!iso) return;
    setLabel(formatScrollChip(iso));
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setLabel(null), SCROLL_CHIP_HIDE_MS);
  }, [scrollRef, topInset]);

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  return { label, handleScroll, markProgrammatic };
}
