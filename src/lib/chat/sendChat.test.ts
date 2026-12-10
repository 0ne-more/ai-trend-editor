import { describe, expect, it, vi } from "vitest";
import { sendChat } from "./sendChat";

const ID = "3f2b8c1e-4d5a-4b6c-8e9f-0a1b2c3d4e5f";

describe("sendChat", () => {
  it("요청 식별자와 원문을 /api/chat으로 보내고 답변을 돌려준다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ success: true, data: { text: "답" } }));
    const result = await sendChat({ requestId: ID, message: "질문" }, { fetch: fetchMock, timeoutMs: 1000 });
    expect(result).toEqual({ ok: true, text: "답" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/chat");
    expect(JSON.parse(init.body)).toEqual({ requestId: ID, message: "질문" });
  });

  it("504는 timeout, 네트워크 오류 응답(502 network)은 network로 구분한다", async () => {
    const timeout = vi.fn().mockResolvedValue(
      Response.json({ success: false, error: { code: "timeout", message: "" } }, { status: 504 }),
    );
    expect(await sendChat({ requestId: ID, message: "q" }, { fetch: timeout, timeoutMs: 1000 })).toEqual({ ok: false, reason: "timeout" });

    const network = vi.fn().mockResolvedValue(
      Response.json({ success: false, error: { code: "network", message: "" } }, { status: 502 }),
    );
    expect(await sendChat({ requestId: ID, message: "q" }, { fetch: network, timeoutMs: 1000 })).toEqual({ ok: false, reason: "network" });
  });

  it("그 밖의 서버 오류는 server다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("x", { status: 500 }));
    expect(await sendChat({ requestId: ID, message: "q" }, { fetch: fetchMock, timeoutMs: 1000 })).toEqual({ ok: false, reason: "server" });
  });

  it("브라우저 연결 실패는 network, 브라우저 쪽 시간 초과는 timeout이다", async () => {
    const offline = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await sendChat({ requestId: ID, message: "q" }, { fetch: offline, timeoutMs: 1000 })).toEqual({ ok: false, reason: "network" });

    const slow = vi.fn().mockRejectedValue(new DOMException("t", "TimeoutError"));
    expect(await sendChat({ requestId: ID, message: "q" }, { fetch: slow, timeoutMs: 1000 })).toEqual({ ok: false, reason: "timeout" });
  });

  it("성공 응답에 답변 텍스트가 없으면 empty다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ success: true, data: {} }));
    expect(await sendChat({ requestId: ID, message: "q" }, { fetch: fetchMock, timeoutMs: 1000 })).toEqual({ ok: false, reason: "empty" });
  });
});
