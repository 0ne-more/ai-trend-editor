import { describe, expect, it } from "vitest";
import { chatReducer, initialChatState, isInputLocked } from "./chatReducer";
import type { ChatState } from "./types";

const T0 = "2026-12-10T01:00:00.000Z";
const T1 = "2026-12-10T01:00:30.000Z";

const send = (state: ChatState, requestId = "r1", text = "오늘의 AI 트렌드와 주요 이슈를 알려줘.") =>
  chatReducer(state, { type: "send", requestId, messageId: `u-${requestId}`, text, at: T0 });

describe("chatReducer", () => {
  it("전송하면 내 말풍선을 즉시 추가하고 대기 상태가 된다", () => {
    const state = send(initialChatState);
    expect(state.messages).toEqual([
      { id: "u-r1", role: "user", text: "오늘의 AI 트렌드와 주요 이슈를 알려줘.", createdAt: T0, requestId: "r1" },
    ]);
    expect(state.pending).toEqual({ requestId: "r1", text: "오늘의 AI 트렌드와 주요 이슈를 알려줘.", slow: false });
    expect(isInputLocked(state)).toBe(true);
  });

  it("원래 상태 객체를 변경하지 않는다", () => {
    const before = initialChatState;
    send(before);
    expect(before.messages).toHaveLength(0);
    expect(before.pending).toBeNull();
  });

  it("대기 중에는 추가 전송을 무시한다", () => {
    const once = send(initialChatState, "r1");
    const twice = send(once, "r2");
    expect(twice).toBe(once);
  });

  it("공백뿐인 질문은 보내지 않는다", () => {
    expect(send(initialChatState, "r1", "   \n ")).toBe(initialChatState);
  });

  it("30초가 지나면 지연 안내 상태가 된다", () => {
    const state = chatReducer(send(initialChatState), { type: "slow", requestId: "r1" });
    expect(state.pending?.slow).toBe(true);
  });

  it("응답을 받으면 대기를 끝내고 개요만 먼저 드러낸다", () => {
    const state = chatReducer(send(initialChatState), {
      type: "received",
      requestId: "r1",
      messageId: "a1",
      blocks: ["개요", "01", "02", "03"],
      at: T1,
    });
    expect(state.pending).toBeNull();
    expect(state.messages[1]).toEqual({
      id: "a1",
      role: "agent",
      requestId: "r1",
      blocks: ["개요", "01", "02", "03"],
      revealed: 1,
      createdAt: T1,
    });
    expect(isInputLocked(state)).toBe(true);
  });

  it("다른 요청의 늦은 응답이나 같은 응답의 중복 수신은 무시한다", () => {
    const pending = send(initialChatState);
    const stale = chatReducer(pending, { type: "received", requestId: "old", messageId: "x", blocks: ["a"], at: T1 });
    expect(stale).toBe(pending);
    const received = chatReducer(pending, { type: "received", requestId: "r1", messageId: "a1", blocks: ["a"], at: T1 });
    const duplicate = chatReducer(received, { type: "received", requestId: "r1", messageId: "a2", blocks: ["a"], at: T1 });
    expect(duplicate).toBe(received);
  });

  it("revealNext는 한 번에 하나씩, 블록 수를 넘지 않게 드러낸다", () => {
    let state = chatReducer(send(initialChatState), {
      type: "received", requestId: "r1", messageId: "a1", blocks: ["개요", "01", "02"], at: T1,
    });
    state = chatReducer(state, { type: "revealNext", messageId: "a1" });
    state = chatReducer(state, { type: "revealNext", messageId: "a1" });
    const done = chatReducer(state, { type: "revealNext", messageId: "a1" });
    expect(done.messages[1]).toMatchObject({ revealed: 3 });
    expect(done).toBe(state);
    expect(isInputLocked(done)).toBe(false);
  });

  it("revealAll은 남은 말풍선을 모두 드러낸다", () => {
    const received = chatReducer(send(initialChatState), {
      type: "received", requestId: "r1", messageId: "a1", blocks: ["개요", "01", "02"], at: T1,
    });
    const state = chatReducer(received, { type: "revealAll" });
    expect(state.messages[1]).toMatchObject({ revealed: 3 });
  });

  it("빈 응답은 실패로 처리한다", () => {
    const state = chatReducer(send(initialChatState), {
      type: "received", requestId: "r1", messageId: "a1", blocks: [], at: T1,
    });
    expect(state.failure).toEqual({ requestId: "r1", text: "오늘의 AI 트렌드와 주요 이슈를 알려줘.", reason: "empty" });
    expect(state.messages).toHaveLength(1);
  });

  it("실패하면 대기를 끝내고 재시도 정보를 남긴다", () => {
    const state = chatReducer(send(initialChatState), { type: "failed", requestId: "r1", reason: "timeout" });
    expect(state.pending).toBeNull();
    expect(state.failure).toEqual({ requestId: "r1", text: "오늘의 AI 트렌드와 주요 이슈를 알려줘.", reason: "timeout" });
    expect(isInputLocked(state)).toBe(false);
  });

  it("재시도는 기존 질문에 연결하고 노란 말풍선을 복제하지 않는다", () => {
    const failed = chatReducer(send(initialChatState), { type: "failed", requestId: "r1", reason: "network" });
    const retried = chatReducer(failed, { type: "retry" });
    expect(retried.messages).toHaveLength(1);
    expect(retried.failure).toBeNull();
    expect(retried.pending).toEqual({ requestId: "r1", text: "오늘의 AI 트렌드와 주요 이슈를 알려줘.", slow: false });
  });

  it("실패 상태에서 새 질문을 보내면 실패 안내를 지운다", () => {
    const failed = chatReducer(send(initialChatState), { type: "failed", requestId: "r1", reason: "network" });
    const next = send(failed, "r2", "새 질문");
    expect(next.failure).toBeNull();
    expect(next.messages).toHaveLength(2);
  });

  it("실패가 없을 때 재시도는 아무 일도 하지 않는다", () => {
    expect(chatReducer(initialChatState, { type: "retry" })).toBe(initialChatState);
  });
});
