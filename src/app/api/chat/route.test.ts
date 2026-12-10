import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ID = "3f2b8c1e-4d5a-4b6c-8e9f-0a1b2c3d4e5f";
const ID2 = "4a2b8c1e-4d5a-4b6c-8e9f-0a1b2c3d4e5f";

const post = (body: unknown, ip = "1.1.1.1") =>
  new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

async function loadRoute() {
  vi.resetModules();
  return import("./route");
}

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.stubEnv("AGENT_MOCK", "");
    vi.stubEnv("AGENT_API_KEY", "secret-key-123");
    vi.stubEnv("AGENT_API_URL", "https://agent.example/run");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("질문 원문을 그대로 전달하고 답변 텍스트만 돌려준다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ outputs: [{ outputs: [{ results: { message: { text: "브리핑" } } }] }] }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await loadRoute();

    const res = await POST(post({ requestId: ID, message: "오늘의 AI 트렌드와 주요 이슈를 알려줘." }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ success: true, data: { text: "브리핑" } });
    expect(JSON.stringify(body)).not.toContain("secret-key-123");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).input_value).toBe("오늘의 AI 트렌드와 주요 이슈를 알려줘.");
  });

  it("같은 요청 식별자의 연속 요청은 에이전트를 한 번만 호출한다", async () => {
    let resolve: (r: Response) => void = () => {};
    const fetchMock = vi.fn().mockImplementation(() => new Promise<Response>((r) => (resolve = r)));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await loadRoute();

    const first = POST(post({ requestId: ID, message: "질문" }));
    const second = POST(post({ requestId: ID, message: "질문" }));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    resolve(Response.json({ text: "답" }));
    expect((await first).status).toBe(200);
    expect((await second).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("잘못된 본문은 400이다", async () => {
    const { POST } = await loadRoute();
    expect((await POST(post({ requestId: ID, message: "  " }))).status).toBe(400);
    expect((await POST(post("{깨진 json"))).status).toBe(400);
  });

  it("API 키가 없으면 500이고 에이전트를 호출하지 않는다", async () => {
    vi.stubEnv("AGENT_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await loadRoute();
    const res = await POST(post({ requestId: ID, message: "질문" }));
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe("not_configured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("시간 초과는 504, 네트워크 오류는 502로 구분한다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("t", "TimeoutError")));
    let route = await loadRoute();
    const timeout = await route.POST(post({ requestId: ID, message: "질문" }));
    expect(timeout.status).toBe(504);
    expect((await timeout.json()).error.code).toBe("timeout");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    route = await loadRoute();
    const network = await route.POST(post({ requestId: ID2, message: "질문" }));
    expect(network.status).toBe(502);
    expect((await network.json()).error.code).toBe("network");
  });

  it("같은 IP에서 1분에 20회를 넘으면 429다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => Response.json({ text: "답" })));
    const { POST } = await loadRoute();
    const statuses = [];
    for (let i = 0; i < 21; i += 1) {
      statuses.push((await POST(post({ requestId: crypto.randomUUID(), message: "질문" }, "9.9.9.9"))).status);
    }
    expect(statuses.slice(0, 20).every((s) => s === 200)).toBe(true);
    expect(statuses[20]).toBe(429);
  });

  it("목업 모드에서는 4.3절 예시 브리핑을 돌려준다", async () => {
    vi.stubEnv("AGENT_MOCK", "1");
    vi.stubEnv("AGENT_MOCK_DELAY_MS", "0");
    vi.stubEnv("AGENT_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await loadRoute();
    const res = await POST(post({ requestId: ID, message: "질문" }));
    expect((await res.json()).data.text).toContain("AI Trend Editor | 오늘의 AI 트렌드");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
