import { describe, expect, it } from "vitest";
import { buildTimeline } from "./timeline";
import type { ChatMessage } from "./types";

const user = (id: string, createdAt: string): ChatMessage => ({
  id,
  role: "user",
  text: "질문",
  createdAt,
  requestId: `r-${id}`,
});
const agent = (id: string, createdAt: string): ChatMessage => ({
  id,
  role: "agent",
  blocks: ["개요"],
  revealed: 1,
  createdAt,
  requestId: `r-${id}`,
});

const chips = (items: ReturnType<typeof buildTimeline>) =>
  items.filter((i) => i.type === "date").map((i) => (i.type === "date" ? i.label : ""));

describe("buildTimeline", () => {
  it("메시지가 없으면 날짜 칩도 없다", () => {
    expect(buildTimeline([])).toEqual([]);
  });

  it("첫 실제 메시지 앞에 날짜 칩을 한 번 넣는다", () => {
    const items = buildTimeline([user("a", "2026-12-10T01:00:00Z")]);
    expect(items.map((i) => i.type)).toEqual(["date", "message"]);
    expect(chips(items)).toEqual(["2026년 12월 10일 목요일"]);
  });

  it("같은 KST 날짜면 여러 건이어도 칩은 하나다", () => {
    const items = buildTimeline([
      user("a", "2026-12-10T01:00:00Z"),
      agent("b", "2026-12-10T01:01:00Z"),
      user("c", "2026-12-10T10:00:00Z"),
      agent("d", "2026-12-10T10:01:00Z"),
    ]);
    expect(chips(items)).toHaveLength(1);
  });

  it("자정 직전 질문과 직후 답변 사이에 금요일 칩을 넣는다", () => {
    const items = buildTimeline([
      user("q", "2026-12-10T14:59:00Z"),
      agent("a", "2026-12-10T15:00:00Z"),
    ]);
    expect(items.map((i) => i.type)).toEqual(["date", "message", "date", "message"]);
    expect(chips(items)).toEqual(["2026년 12월 10일 목요일", "2026년 12월 11일 금요일"]);
  });

  it("며칠을 건너뛰어도 사이 날짜의 빈 칩은 만들지 않는다", () => {
    const items = buildTimeline([
      user("mon", "2026-12-07T01:00:00Z"),
      user("thu", "2026-12-10T01:00:00Z"),
    ]);
    expect(chips(items)).toEqual(["2026년 12월 7일 월요일", "2026년 12월 10일 목요일"]);
  });

  it("메시지 항목에 KST 날짜 키를 함께 담는다", () => {
    const [, item] = buildTimeline([user("a", "2026-12-10T15:30:00Z")]);
    expect(item.type === "message" && item.dateKey).toBe("2026-12-11");
  });
});
