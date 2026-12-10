// 브라우저 → 자체 서버(/api/chat) 호출. 네트워크 오류와 응답 지연을 구분해 돌려준다.
import type { FailureReason } from "./types";

// 서버 함수 최대 실행 시간(300초)보다 약간 길게 기다린다.
export const CLIENT_TIMEOUT_MS = 305_000;

export type SendResult = { ok: true; text: string } | { ok: false; reason: FailureReason };

interface SendOptions {
  fetch?: typeof fetch;
  timeoutMs?: number;
}

interface ApiBody {
  success?: boolean;
  data?: { text?: unknown };
  error?: { code?: unknown };
}

const isTimeoutError = (error: unknown): boolean =>
  error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");

async function readApiBody(response: Response): Promise<ApiBody> {
  try {
    return (await response.json()) as ApiBody;
  } catch {
    return {};
  }
}

function reasonFor(status: number, code: unknown): FailureReason {
  if (status === 504 || code === "timeout") return "timeout";
  if (code === "network") return "network";
  return "server";
}

export async function sendChat(
  payload: { requestId: string; message: string },
  { fetch: doFetch = fetch, timeoutMs = CLIENT_TIMEOUT_MS }: SendOptions = {},
): Promise<SendResult> {
  let response: Response;
  try {
    response = await doFetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    return { ok: false, reason: isTimeoutError(error) ? "timeout" : "network" };
  }

  const body = await readApiBody(response);
  if (!response.ok || body.success !== true) {
    return { ok: false, reason: reasonFor(response.status, body.error?.code) };
  }
  const text = body.data?.text;
  if (typeof text !== "string" || text.trim().length === 0) return { ok: false, reason: "empty" };
  return { ok: true, text };
}
