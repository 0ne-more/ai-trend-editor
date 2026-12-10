"use client";

// 채팅방 최상위: 반투명 헤더 + 스크롤 영역 + 하단 고정 영역을 조립한다.
import { useCallback, useEffect, useRef, useState } from "react";
import { useChatController } from "@/hooks/useChatController";
import { useScrollDateChip } from "@/hooks/useScrollDateChip";
import { useStickToBottom } from "@/hooks/useStickToBottom";
import type { ChatState } from "@/lib/chat/types";
import { BottomDock } from "./BottomDock";
import { EmptyIntro } from "./EmptyIntro";
import { MessageList } from "./MessageList";
import styles from "./ChatRoom.module.css";

const HEADER_HEIGHT = 56;

const contentVersionOf = (state: ChatState): string =>
  [
    state.messages.length,
    state.messages.reduce((sum, m) => sum + (m.role === "agent" ? m.revealed : 0), 0),
    state.pending ? `p${state.pending.slow ? "s" : ""}` : "",
    state.failure ? "f" : "",
  ].join(":");

/** 하단 고정 영역의 높이를 재서 스크롤 영역 아래 여백으로 쓴다. */
function useElementHeight(ref: React.RefObject<HTMLElement | null>): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.borderBoxSize?.[0]?.blockSize ?? el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return height;
}

export function ChatRoom() {
  const { state, timeline, locked, send, retry, announcement } = useChatController();
  const scrollRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const dockHeight = useElementHeight(dockRef);
  const [sentCount, setSentCount] = useState(0);

  const dateChip = useScrollDateChip(scrollRef, HEADER_HEIGHT);
  const stick = useStickToBottom(scrollRef, {
    contentVersion: contentVersionOf(state),
    forceScrollVersion: sentCount,
    onProgrammaticScroll: dateChip.markProgrammatic,
  });

  const handleSend = useCallback(
    (text: string) => {
      const sent = send(text);
      if (sent) setSentCount((n) => n + 1);
      return sent;
    },
    [send],
  );

  const isEmpty = state.messages.length === 0;

  return (
    <main className={styles.room}>
      <header className={styles.header}>
        <span className={styles.headerTitle}>AI Trend Editor</span>
      </header>

      <div
        ref={scrollRef}
        className={styles.scroller}
        style={{ paddingBottom: dockHeight + 12 }}
        onScroll={() => {
          stick.handleScroll();
          dateChip.handleScroll();
        }}
      >
        {isEmpty ? (
          <EmptyIntro />
        ) : (
          <MessageList timeline={timeline} pending={state.pending} failure={state.failure} onRetry={retry} />
        )}
      </div>

      {dateChip.label && (
        <span className={styles.scrollChip} aria-hidden="true">
          {dateChip.label}
        </span>
      )}

      {stick.hasNewBelow && (
        <button
          type="button"
          className={styles.newAnswerButton}
          style={{ bottom: dockHeight + 10 }}
          onClick={() => stick.scrollToBottom("smooth")}
        >
          새 답변 보기
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </svg>
        </button>
      )}

      <BottomDock ref={dockRef} locked={locked} onSend={handleSend} />

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </main>
  );
}
