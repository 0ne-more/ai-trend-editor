// 빌더 운영 엔드포인트 호출. 서버에서만 사용하며 API 키를 응답·오류·로그에 담지 않는다.
import { extractAgentText } from "./extractAgentText";

export type AgentErrorKind = "timeout" | "network" | "upstream" | "empty";

export class AgentError extends Error {
  constructor(
    readonly kind: AgentErrorKind,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "AgentError";
  }
}

export interface AgentConfig {
  url: string;
  apiKey: string;
  timeoutMs: number;
  fetch?: typeof fetch;
}

const isTimeoutError = (error: unknown): boolean =>
  error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");

async function readBody(response: Response): Promise<unknown> {
  const raw = await response.text();
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

async function request(message: string, config: AgentConfig): Promise<Response> {
  const doFetch = config.fetch ?? fetch;
  try {
    return await doFetch(config.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": config.apiKey },
      body: JSON.stringify({ input_value: message, input_type: "chat", output_type: "chat" }),
      signal: AbortSignal.timeout(config.timeoutMs),
      cache: "no-store",
    });
  } catch (error) {
    if (isTimeoutError(error)) throw new AgentError("timeout", "에이전트 응답 시간이 초과되었습니다.");
    throw new AgentError("network", "에이전트에 연결하지 못했습니다.");
  }
}

/** 질문 한 건을 에이전트에 보내고 답변 텍스트를 돌려준다. 질문당 호출은 한 번이다. */
export async function callAgent(message: string, config: AgentConfig): Promise<string> {
  const response = await request(message, config);
  if (!response.ok) {
    throw new AgentError("upstream", `에이전트가 오류를 반환했습니다(HTTP ${response.status}).`, response.status);
  }
  const text = extractAgentText(await readBody(response));
  if (text === null) throw new AgentError("empty", "에이전트 응답에서 답변을 찾지 못했습니다.");
  return text;
}
