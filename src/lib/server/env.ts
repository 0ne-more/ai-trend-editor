// 서버 환경변수 읽기. API 키는 이 모듈을 거쳐 서버에서만 사용한다.

export const DEFAULT_AGENT_URL = "https://ai-trend-editor-c980d2.agent.be-myagent.ai/agent/v1/run";

// Vercel 함수 최대 실행 시간(300초)보다 조금 짧게 잡아 정상적인 시간 초과 응답을 돌려준다.
export const UPSTREAM_TIMEOUT_MS = 280_000;

export type AgentMode =
  | { kind: "live"; url: string; apiKey: string }
  | { kind: "mock"; delayMs: number }
  | { kind: "unconfigured" };

export function readAgentMode(env: NodeJS.ProcessEnv = process.env): AgentMode {
  if (env.AGENT_MOCK === "1") {
    const delay = Number(env.AGENT_MOCK_DELAY_MS ?? "1500");
    return { kind: "mock", delayMs: Number.isFinite(delay) && delay >= 0 ? delay : 1500 };
  }
  const apiKey = env.AGENT_API_KEY?.trim();
  if (!apiKey) return { kind: "unconfigured" };
  return { kind: "live", url: env.AGENT_API_URL?.trim() || DEFAULT_AGENT_URL, apiKey };
}
