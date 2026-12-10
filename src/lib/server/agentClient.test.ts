import { describe, expect, it, vi } from "vitest";
import { AgentError, callAgent } from "./agentClient";

const config = { url: "https://agent.example/agent/v1/run", apiKey: "test-key", timeoutMs: 1000 };

const okResponse = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });

describe("callAgent", () => {
  it("빌더 형식(input_value, input_type, output_type)과 x-api-key 헤더로 호출한다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ text: "답변" }));
    const text = await callAgent("질문", { ...config, fetch: fetchMock });
    expect(text).toBe("답변");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(config.url);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "Content-Type": "application/json", "x-api-key": "test-key" });
    expect(JSON.parse(init.body)).toEqual({ input_value: "질문", input_type: "chat", output_type: "chat" });
  });

  it("HTTP 오류는 upstream 오류다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("nope", { status: 500 }));
    await expect(callAgent("q", { ...config, fetch: fetchMock })).rejects.toMatchObject({ kind: "upstream" });
  });

  it("시간 초과는 timeout 오류다", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError"));
    await expect(callAgent("q", { ...config, fetch: fetchMock })).rejects.toMatchObject({ kind: "timeout" });
  });

  it("네트워크 실패는 network 오류다", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    await expect(callAgent("q", { ...config, fetch: fetchMock })).rejects.toMatchObject({ kind: "network" });
  });

  it("답변을 찾을 수 없으면 empty 오류다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ foo: 1 }));
    await expect(callAgent("q", { ...config, fetch: fetchMock })).rejects.toMatchObject({ kind: "empty" });
  });

  it("JSON이 아닌 정상 응답은 본문 텍스트를 답변으로 쓴다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("평문", { status: 200 }));
    await expect(callAgent("q", { ...config, fetch: fetchMock })).resolves.toBe("평문");
  });

  it("오류 메시지에 API 키를 담지 않는다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("bad", { status: 401 }));
    const error = await callAgent("q", { ...config, fetch: fetchMock }).then(
      () => null,
      (e: AgentError) => e,
    );
    expect(error).toBeInstanceOf(AgentError);
    expect(String(error?.message)).not.toContain("test-key");
  });
});
