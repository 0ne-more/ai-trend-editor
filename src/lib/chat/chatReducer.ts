// 대화 상태 전이. 순수 함수이며 원래 상태를 변경하지 않는다.
import type { AgentMessage, ChatAction, ChatMessage, ChatState } from "./types";

export const initialChatState: ChatState = {
  messages: [],
  pending: null,
  failure: null,
};

const isAgent = (message: ChatMessage): message is AgentMessage => message.role === "agent";

const hasUnrevealed = (state: ChatState): boolean =>
  state.messages.some((m) => isAgent(m) && m.revealed < m.blocks.length);

/** 대기 중이거나 아직 다 드러내지 않은 답변이 있으면 추천·전송을 잠근다. */
export function isInputLocked(state: ChatState): boolean {
  return state.pending !== null || hasUnrevealed(state);
}

function reduceSend(state: ChatState, action: Extract<ChatAction, { type: "send" }>): ChatState {
  if (isInputLocked(state) || action.text.trim().length === 0) return state;
  return {
    messages: [
      ...state.messages,
      { id: action.messageId, role: "user", text: action.text, createdAt: action.at, requestId: action.requestId },
    ],
    pending: { requestId: action.requestId, text: action.text, slow: false },
    failure: null,
  };
}

function reduceReceived(state: ChatState, action: Extract<ChatAction, { type: "received" }>): ChatState {
  if (state.pending?.requestId !== action.requestId) return state;
  if (action.blocks.length === 0) {
    return { ...state, pending: null, failure: { requestId: action.requestId, text: state.pending.text, reason: "empty" } };
  }
  const message: AgentMessage = {
    id: action.messageId,
    role: "agent",
    requestId: action.requestId,
    blocks: action.blocks,
    revealed: 1, // 개요는 즉시 표시
    createdAt: action.at,
  };
  return { ...state, messages: [...state.messages, message], pending: null };
}

function revealMessages(state: ChatState, shouldReveal: (m: AgentMessage) => boolean, nextCount: (m: AgentMessage) => number): ChatState {
  const targets = state.messages.filter((m) => isAgent(m) && shouldReveal(m) && m.revealed < m.blocks.length);
  if (targets.length === 0) return state;
  return {
    ...state,
    messages: state.messages.map((m) =>
      isAgent(m) && targets.includes(m) ? { ...m, revealed: nextCount(m) } : m,
    ),
  };
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "send":
      return reduceSend(state, action);
    case "slow":
      return state.pending?.requestId === action.requestId && !state.pending.slow
        ? { ...state, pending: { ...state.pending, slow: true } }
        : state;
    case "received":
      return reduceReceived(state, action);
    case "failed":
      return state.pending?.requestId === action.requestId
        ? { ...state, pending: null, failure: { requestId: action.requestId, text: state.pending.text, reason: action.reason } }
        : state;
    case "retry":
      return state.failure === null || state.pending !== null
        ? state
        : { ...state, failure: null, pending: { requestId: state.failure.requestId, text: state.failure.text, slow: false } };
    case "revealNext":
      return revealMessages(state, (m) => m.id === action.messageId, (m) => m.revealed + 1);
    case "revealAll":
      return revealMessages(state, () => true, (m) => m.blocks.length);
  }
}
