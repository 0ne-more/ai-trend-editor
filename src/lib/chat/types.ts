// 대화 상태 타입. 시각은 모두 UTC ISO 8601 문자열로 보관한다.

export interface UserMessage {
  id: string;
  role: "user";
  text: string;
  createdAt: string; // 전송 시각
  requestId: string;
}

export interface AgentMessage {
  id: string;
  role: "agent";
  blocks: string[]; // 말풍선 단위로 나눈 응답
  revealed: number; // 지금까지 화면에 드러낸 말풍선 수(재렌더링·탭 복귀 시 중복 방지)
  createdAt: string; // 전체 답변을 수신한 시각
  requestId: string;
}

export type ChatMessage = UserMessage | AgentMessage;

export type FailureReason = "timeout" | "network" | "server" | "empty";

export interface PendingRequest {
  requestId: string;
  text: string;
  slow: boolean; // 30초 이상 대기
}

export interface FailedRequest {
  requestId: string;
  text: string;
  reason: FailureReason;
}

export interface ChatState {
  messages: ChatMessage[];
  pending: PendingRequest | null;
  failure: FailedRequest | null;
}

export type ChatAction =
  | { type: "send"; requestId: string; messageId: string; text: string; at: string }
  | { type: "slow"; requestId: string }
  | { type: "received"; requestId: string; messageId: string; blocks: string[]; at: string }
  | { type: "failed"; requestId: string; reason: FailureReason }
  | { type: "retry" }
  | { type: "revealNext"; messageId: string }
  | { type: "revealAll" };
