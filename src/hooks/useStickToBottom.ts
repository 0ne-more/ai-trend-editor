"use client";

// 맨 아래에서 기다리던 경우만 새 말풍선을 따라가고, 위에서 읽는 중이면 '새 답변 보기'를 띄운다.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const BOTTOM_THRESHOLD_PX = 48;

interface Options {
  contentVersion: string; // 화면 내용이 바뀔 때마다 달라지는 값
  forceScrollVersion: number; // 내가 질문을 보낼 때 증가 → 항상 맨 아래로
  onProgrammaticScroll?: (behavior: ScrollBehavior) => void;
}

export function useStickToBottom(scrollRef: React.RefObject<HTMLElement | null>, options: Options) {
  const { contentVersion, forceScrollVersion, onProgrammaticScroll } = options;
  const atBottomRef = useRef(true);
  const [hasNewBelow, setHasNewBelow] = useState(false);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = "auto") => {
      const el = scrollRef.current;
      if (!el) return;
      onProgrammaticScroll?.(behavior);
      el.scrollTo({ top: el.scrollHeight, behavior });
      atBottomRef.current = true;
      setHasNewBelow(false);
    },
    [scrollRef, onProgrammaticScroll],
  );

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_THRESHOLD_PX;
    atBottomRef.current = atBottom;
    if (atBottom) setHasNewBelow(false);
  }, [scrollRef]);

  // 새 내용: 맨 아래였으면 따라가고, 아니면 버튼만 표시
  useLayoutEffect(() => {
    if (atBottomRef.current) {
      scrollToBottom("auto");
    } else {
      setHasNewBelow(true);
    }
  }, [contentVersion, scrollToBottom]);

  // 내가 보낸 질문은 항상 보이도록 맨 아래로 이동
  useLayoutEffect(() => {
    if (forceScrollVersion > 0) scrollToBottom("auto");
  }, [forceScrollVersion, scrollToBottom]);

  // 하단 영역 높이 변화(추천 패널 접기 등)에도 맨 아래 유지
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (atBottomRef.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollRef]);

  return { handleScroll, hasNewBelow, scrollToBottom };
}
