import { describe, expect, it } from "vitest";
import { formatDateChip, formatMessageTime, formatScrollChip, kstDateKey } from "./kst";

// 2026-12-10(목) 오후 11:59 KST = 2026-12-10T14:59Z
const THU_2359 = "2026-12-10T14:59:00.000Z";
// 2026-12-11(금) 오전 12:00 KST = 2026-12-10T15:00Z
const FRI_0000 = "2026-12-10T15:00:00.000Z";

describe("kstDateKey", () => {
  it("UTC 시각을 KST 날짜로 묶는다", () => {
    expect(kstDateKey(THU_2359)).toBe("2026-12-10");
    expect(kstDateKey(FRI_0000)).toBe("2026-12-11");
  });
});

describe("formatDateChip", () => {
  it("연·월·일·요일을 모두 표시한다", () => {
    expect(formatDateChip(THU_2359)).toBe("2026년 12월 10일 목요일");
    expect(formatDateChip(FRI_0000)).toBe("2026년 12월 11일 금요일");
  });
});

describe("formatScrollChip", () => {
  it("'월. 일. 요일' 짧은 형식으로 표시한다", () => {
    expect(formatScrollChip(THU_2359)).toBe("12. 10. 목");
    expect(formatScrollChip("2026-01-04T03:00:00.000Z")).toBe("1. 4. 일");
  });
});

describe("formatMessageTime", () => {
  it.each([
    ["2026-12-10T00:05:00.000Z", "오전 9:05"],
    ["2026-12-10T10:14:00.000Z", "오후 7:14"],
    [THU_2359, "오후 11:59"],
    [FRI_0000, "오전 12:00"],
    ["2026-12-10T03:00:00.000Z", "오후 12:00"],
    ["2026-12-10T02:59:00.000Z", "오전 11:59"],
  ])("%s → %s", (iso, expected) => {
    expect(formatMessageTime(iso)).toBe(expected);
  });
});
