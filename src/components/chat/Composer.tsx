"use client";

// 메시지 입력창. 데스크톱은 Enter 전송·Shift+Enter 줄바꿈, 모바일은 전송 버튼.
// 한글 조합 중 Enter는 보내지 않는다. 잠금 중에도 작성은 가능하다.
import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { useIsCoarsePointer } from "@/hooks/useMediaQuery";
import styles from "./BottomDock.module.css";

const MAX_TEXTAREA_HEIGHT = 120;

interface Props {
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  locked: boolean;
  suggestionsOpen: boolean;
  suggestionsId: string;
  onToggleSuggestions: () => void;
}

export function Composer(props: Props) {
  const { draft, onDraftChange, onSubmit, locked, suggestionsOpen, suggestionsId, onToggleSuggestions } = props;
  const coarse = useIsCoarsePointer();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canSend = !locked && draft.trim().length > 0;

  // 내용에 맞춰 높이를 늘린다(최대 5줄 정도).
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [draft]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || coarse) return;
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (canSend) onSubmit();
  };

  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSubmit();
      }}
    >
      <button
        type="button"
        className={styles.plusButton}
        aria-label={suggestionsOpen ? "추천 질문 닫기" : "추천 질문 열기"}
        aria-expanded={suggestionsOpen}
        aria-controls={suggestionsId}
        onClick={onToggleSuggestions}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className={suggestionsOpen ? styles.plusOpen : ""}>
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
      <label htmlFor="message-input" className="sr-only">
        메시지 입력
      </label>
      <textarea
        id="message-input"
        ref={textareaRef}
        className={styles.input}
        rows={1}
        placeholder="메시지 입력"
        value={draft}
        maxLength={1000}
        enterKeyHint={coarse ? "enter" : "send"}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <button type="submit" className={styles.sendButton} aria-label="전송" disabled={!canSend}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 19V6M6 11.5 12 5.5l6 6" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </form>
  );
}
