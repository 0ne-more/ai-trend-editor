import { describe, expect, it } from "vitest";
import { DEFAULT_AGENT_URL, readAgentMode } from "./env";

describe("readAgentMode", () => {
  it("키가 있으면 live, 주소가 없으면 기본 운영 엔드포인트를 쓴다", () => {
    expect(readAgentMode({ AGENT_API_KEY: " k " } as unknown as NodeJS.ProcessEnv)).toEqual({
      kind: "live",
      url: DEFAULT_AGENT_URL,
      apiKey: "k",
    });
  });

  it("키가 없으면 unconfigured다", () => {
    expect(readAgentMode({} as unknown as NodeJS.ProcessEnv)).toEqual({ kind: "unconfigured" });
  });

  it("AGENT_MOCK=1이면 목업 모드이고 잘못된 지연값은 기본값을 쓴다", () => {
    expect(readAgentMode({ AGENT_MOCK: "1", AGENT_MOCK_DELAY_MS: "200" } as unknown as NodeJS.ProcessEnv)).toEqual({ kind: "mock", delayMs: 200 });
    expect(readAgentMode({ AGENT_MOCK: "1", AGENT_MOCK_DELAY_MS: "abc" } as unknown as NodeJS.ProcessEnv)).toEqual({ kind: "mock", delayMs: 1500 });
  });
});
