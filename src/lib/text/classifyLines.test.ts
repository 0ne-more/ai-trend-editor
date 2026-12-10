import { describe, expect, it } from "vitest";
import { classifyLines } from "./classifyLines";

describe("classifyLines", () => {
  it("여러 줄 블록의 첫 줄은 제목, 메타 줄은 meta, 나머지는 본문이다", () => {
    const block = "01. [서비스] 제목\n본문입니다.\n게시일: 2026-12-10 | 출처: 블로그";
    expect(classifyLines(block)).toEqual([
      { kind: "title", text: "01. [서비스] 제목" },
      { kind: "body", text: "본문입니다." },
      { kind: "meta", text: "게시일: 2026-12-10 | 출처: 블로그" },
    ]);
  });

  it("조회 기간·핵심 이슈 줄도 meta다", () => {
    const lines = classifyLines("제목\n조회 기간: A ~ B KST\n핵심 이슈: 3개\n요약");
    expect(lines.map((l) => l.kind)).toEqual(["title", "meta", "meta", "body"]);
  });

  it("한 줄짜리 블록은 제목으로 강조하지 않는다", () => {
    expect(classifyLines("짧은 답변입니다.")).toEqual([{ kind: "body", text: "짧은 답변입니다." }]);
  });

  it("마크다운 제목 기호는 떼고 제목으로 표시한다", () => {
    expect(classifyLines("본문\n## 오늘의 주요 흐름")).toEqual([
      { kind: "body", text: "본문" },
      { kind: "subtitle", text: "오늘의 주요 흐름" },
    ]);
  });

  it("빈 줄은 문단 간격으로 남긴다", () => {
    expect(classifyLines("첫 문단\n\n둘째 문단").map((l) => l.kind)).toEqual(["body", "blank", "body"]);
  });

  it("긴 첫 줄은 제목으로 보지 않는다", () => {
    const long = "가".repeat(90);
    expect(classifyLines(`${long}\n다음`)[0].kind).toBe("body");
  });
});
