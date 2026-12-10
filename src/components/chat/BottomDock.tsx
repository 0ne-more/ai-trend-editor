"use client";

// 하단 고정 영역: 추천 질문 패널 + 입력창.
// 키보드가 열리면 추천 패널을 접고, 닫히면 직전 상태를 복원한다.
import { forwardRef, useEffect, useRef, useState } from "react";
import { useKeyboardOpen } from "@/hooks/useKeyboardOpen";
import { Composer } from "./Composer";
import { SuggestionPanel } from "./SuggestionPanel";
import styles from "./BottomDock.module.css";

const SUGGESTIONS_ID = "suggestion-panel";

interface Props {
  locked: boolean;
  onSend: (text: string) => boolean;
}

export const BottomDock = forwardRef<HTMLDivElement, Props>(function BottomDock({ locked, onSend }, ref) {
  const [draft, setDraft] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(true);
  const keyboardOpen = useKeyboardOpen();
  const beforeKeyboard = useRef<boolean | null>(null);

  useEffect(() => {
    if (keyboardOpen) {
      beforeKeyboard.current = suggestionsOpen;
      setSuggestionsOpen(false);
    } else if (beforeKeyboard.current !== null) {
      setSuggestionsOpen(beforeKeyboard.current);
      beforeKeyboard.current = null;
    }
    // suggestionsOpen은 키보드가 열리는 순간의 값만 필요하다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyboardOpen]);

  const submitDraft = () => {
    // 직접 보낸 초안만 비운다.
    if (onSend(draft)) setDraft("");
  };

  return (
    <div ref={ref} className={styles.dock}>
      {suggestionsOpen && (
        <SuggestionPanel id={SUGGESTIONS_ID} disabled={locked} onSelect={(text) => onSend(text)} />
      )}
      <Composer
        draft={draft}
        onDraftChange={setDraft}
        onSubmit={submitDraft}
        locked={locked}
        suggestionsOpen={suggestionsOpen}
        suggestionsId={SUGGESTIONS_ID}
        onToggleSuggestions={() => setSuggestionsOpen((open) => !open)}
      />
    </div>
  );
});
