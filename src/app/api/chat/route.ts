// 브라우저 → 자체 서버 → 빌더 운영 엔드포인트 프록시.
// API 키는 서버 환경변수에만 있고, 응답에는 답변 텍스트만 담는다.
import { AgentError, callAgent } from "@/lib/server/agentClient";
import { readAgentMode, UPSTREAM_TIMEOUT_MS } from "@/lib/server/env";
import { createInflightRegistry } from "@/lib/server/inflight";
import { createRateLimiter } from "@/lib/server/rateLimiter";
import { parseChatRequest } from "@/lib/server/requestSchema";
import { SAMPLE_BRIEFING_WITH_SOURCES } from "@/lib/briefing/sampleBriefing";

// 60초를 넘는 응답을 지원하기 위해 함수 실행 시간을 늘린다(Vercel 기준 최대 300초).
export const maxDuration = 300;

type ErrorCode = "invalid_request" | "rate_limited" | "not_configured" | "timeout" | "network" | "upstream" | "empty";

const inflight = createInflightRegistry<string>();
const limiter = createRateLimiter({ limit: 20, windowMs: 60_000 });

const STATUS: Record<ErrorCode, number> = {
  invalid_request: 400,
  rate_limited: 429,
  not_configured: 500,
  timeout: 504,
  network: 502,
  upstream: 502,
  empty: 502,
};

const fail = (code: ErrorCode, message: string) =>
  Response.json({ success: false, error: { code, message } }, { status: STATUS[code] });

const clientKey = (request: Request): string =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function runAgent(message: string): Promise<string> {
  const mode = readAgentMode();
  if (mode.kind === "mock") {
    await wait(mode.delayMs);
    return SAMPLE_BRIEFING_WITH_SOURCES;
  }
  if (mode.kind === "unconfigured") {
    throw new AgentError("upstream", "서버에 AGENT_API_KEY가 설정되지 않았습니다.", 500);
  }
  return callAgent(message, { url: mode.url, apiKey: mode.apiKey, timeoutMs: UPSTREAM_TIMEOUT_MS });
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!limiter.check(clientKey(request))) {
    return fail("rate_limited", "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.");
  }
  const parsed = parseChatRequest(await readJson(request));
  if (!parsed.ok) return fail("invalid_request", parsed.error);

  if (readAgentMode().kind === "unconfigured") {
    console.error("[api/chat] AGENT_API_KEY 환경변수가 설정되지 않았습니다.");
    return fail("not_configured", "서버 설정이 완료되지 않았습니다.");
  }

  const { requestId, message } = parsed.value;
  try {
    const text = await inflight.run(requestId, () => runAgent(message));
    return Response.json({ success: true, data: { text } });
  } catch (error) {
    if (error instanceof AgentError) {
      // 키나 질문 원문은 기록하지 않는다.
      console.error(`[api/chat] 에이전트 호출 실패: kind=${error.kind} status=${error.status ?? "-"}`);
      return fail(error.kind, error.message);
    }
    console.error("[api/chat] 예상하지 못한 오류", error instanceof Error ? error.name : "unknown");
    return fail("upstream", "응답을 처리하지 못했습니다.");
  }
}
