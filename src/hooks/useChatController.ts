"use client";

// 대화 상태와 서버 호출, 지연 안내, 순차 표시를 묶는 훅.
import { useCallback, useEffect, useMemo, useReducer } from "react";
import { splitBriefing } from "@/lib/briefing/splitBriefing";
import { chatReducer, initialChatState, isInputLocked } from "@/lib/chat/chatReducer";
import { sendChat } from "@/lib/chat/sendChat";
import { buildTimeline } from "@/lib/chat/timeline";
import type { ChatState } from "@/lib/chat/types";
import { usePrefersReducedMotion } from "./useMediaQuery";

export const SLOW_NOTICE_MS = 30_000;
export const REVEAL_INTERVAL_MS = 450;

const nowIso = () => new Date().toISOString();

/**
 * 화면 읽기 도구 안내 문구. 상태에서 바로 계산하며,
 * 값이 바뀔 때만 aria-live가 읽으므로 '답변 준비 중'·'브리핑 도착'은 각 한 번씩만 알린다.
 */
function announcementFor(state: ChatState): string {
  if (state.pending) return "답변 준비 중";
  if (state.failure) return "응답을 받지 못했어요.";
  return state.messages.at(-1)?.role === "agent" ? "브리핑 도착" : "";
}

/** 대기 중인 요청을 서버로 보내고 결과를 반영한다. 재시도도 같은 경로를 탄다. */
function usePendingRequest(state: ChatState, dispatch: React.Dispatch<Parameters<typeof chatReducer>[1]>) {
  const requestId = state.pending?.requestId;
  const text = state.pending?.text;

  useEffect(() => {
    if (!requestId || text === undefined) return;
    let active = true;
    const slowTimer = window.setTimeout(() => dispatch({ type: "slow", requestId }), SLOW_NOTICE_MS);

    sendChat({ requestId, message: text }).then((result) => {
      if (!active) return;
      if (result.ok) {
        dispatch({ type: "received", requestId, messageId: crypto.randomUUID(), blocks: splitBriefing(result.text), at: nowIso() });
      } else {
        dispatch({ type: "failed", requestId, reason: result.reason });
      }
    });

    return () => {
      active = false;
      window.clearTimeout(slowTimer);
    };
    // slow 플래그 변화에는 다시 실행하지 않는다. 재시도는 requestId가 null을 거쳐 다시 설정되므로 재실행된다.
  }, [requestId, text, dispatch]);
}

/** 받은 응답의 나머지 말풍선을 450ms 간격으로 하나씩 드러낸다. */
function useSequentialReveal(state: ChatState, dispatch: React.Dispatch<Parameters<typeof chatReducer>[1]>) {
  const reducedMotion = usePrefersReducedMotion();
  const next = state.messages.find((m) => m.role === "agent" && m.revealed < m.blocks.length);
  const nextId = next?.id;
  const nextRevealed = next?.role === "agent" ? next.revealed : 0;

  useEffect(() => {
    if (!nextId) return;
    if (reducedMotion) {
      dispatch({ type: "revealAll" });
      return;
    }
    const timer = window.setTimeout(() => dispatch({ type: "revealNext", messageId: nextId }), REVEAL_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [nextId, nextRevealed, reducedMotion, dispatch]);
}

export function useChatController() {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const locked = isInputLocked(state);

  usePendingRequest(state, dispatch);
  useSequentialReveal(state, dispatch);

  // 같은 렌더 사이클 안의 빠른 연속 탭은 리듀서가 대기 상태를 보고 무시한다.
  const send = useCallback(
    (text: string): boolean => {
      if (locked || text.trim().length === 0) return false;
      const requestId = crypto.randomUUID();
      dispatch({ type: "send", requestId, messageId: `u-${requestId}`, text, at: nowIso() });
      return true;
    },
    [locked],
  );

  const retry = useCallback(() => dispatch({ type: "retry" }), []);
  const timeline = useMemo(() => buildTimeline(state.messages), [state.messages]);

  return { state, timeline, locked, send, retry, announcement: announcementFor(state) };
}
