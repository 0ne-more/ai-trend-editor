import { describe, expect, it } from "vitest";
import { parseChatRequest, MAX_MESSAGE_LENGTH } from "./requestSchema";

const ID = "3f2b8c1e-4d5a-4b6c-8e9f-0a1b2c3d4e5f";

describe("parseChatRequest", () => {
  it("정상 요청은 원문 그대로 통과한다", () => {
    const result = parseChatRequest({ requestId: ID, message: "  오늘의 AI 트렌드와 주요 이슈를 알려줘. " });
    expect(result).toEqual({ ok: true, value: { requestId: ID, message: "  오늘의 AI 트렌드와 주요 이슈를 알려줘. " } });
  });

  it("공백뿐인 질문은 거부한다", () => {
    expect(parseChatRequest({ requestId: ID, message: " \n " }).ok).toBe(false);
  });

  it("요청 식별자가 UUID가 아니면 거부한다", () => {
    expect(parseChatRequest({ requestId: "abc", message: "질문" }).ok).toBe(false);
  });

  it("너무 긴 질문은 거부한다", () => {
    expect(parseChatRequest({ requestId: ID, message: "가".repeat(MAX_MESSAGE_LENGTH + 1) }).ok).toBe(false);
  });

  it("객체가 아니면 거부한다", () => {
    expect(parseChatRequest("문자열").ok).toBe(false);
    expect(parseChatRequest(null).ok).toBe(false);
  });
});
