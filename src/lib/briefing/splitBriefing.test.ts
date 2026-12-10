import { describe, expect, it } from "vitest";
import { splitBriefing } from "./splitBriefing";
import { SAMPLE_BRIEFING } from "./sampleBriefing";

const issue = (n: number) =>
  `${String(n).padStart(2, "0")}. [서비스] 이슈 ${n}\n본문 ${n}\n게시일: 2026-12-10 | 출처: 출처 ${n}`;

describe("splitBriefing", () => {
  it("4.3절 원문을 개요 → 01 → 02 → 03 네 말풍선으로 나눈다", () => {
    const blocks = splitBriefing(SAMPLE_BRIEFING);
    expect(blocks).toHaveLength(4);
    expect(blocks[0].startsWith("AI Trend Editor | 오늘의 AI 트렌드")).toBe(true);
    expect(blocks[0]).toContain("(01, 02)");
    expect(blocks[1].startsWith("01. [서비스] 구글")).toBe(true);
    expect(blocks[2].startsWith("02. [서비스] 메타")).toBe(true);
    expect(blocks[3].startsWith("03. [비즈니스] 엔비디아")).toBe(true);
  });

  it("구분선은 말풍선에 남기지 않고, 게시일·출처는 해당 이슈의 마지막 줄로 남긴다", () => {
    const blocks = splitBriefing(SAMPLE_BRIEFING);
    blocks.forEach((block) => expect(block).not.toMatch(/^\s*---\s*$/m));
    expect(blocks[1].split("\n").at(-1)).toBe(
      "게시일: 2026-12-10 | 출처: 구글 클라우드 공식 블로그",
    );
  });

  it("평문 출처 표시와 줄바꿈을 그대로 보존한다", () => {
    const blocks = splitBriefing(SAMPLE_BRIEFING);
    expect(blocks[1]).toContain("공개했습니다.cloud.google.com+1");
    expect(blocks[0].split("\n")).toHaveLength(5);
  });

  it("CRLF 줄바꿈과 구분선 앞뒤 공백을 무시한다", () => {
    const crlf = SAMPLE_BRIEFING.replace(/\n/g, "\r\n").replace(/\n---\r/g, "\n  ---  \r");
    const blocks = splitBriefing(crlf);
    expect(blocks).toHaveLength(4);
    blocks.forEach((block) => expect(block).not.toContain("\r"));
  });

  it("빈 블록은 건너뛴다", () => {
    const text = `개요\n---\n\n---\n${issue(1)}\n---\n   \n---`;
    expect(splitBriefing(text)).toEqual(["개요", issue(1)]);
  });

  it("이슈가 5건이면 개요 포함 6개, 1건이면 2개다", () => {
    const five = ["개요", 1, 2, 3, 4, 5].map((v) => (typeof v === "number" ? issue(v) : v)).join("\n---\n");
    expect(splitBriefing(five)).toHaveLength(6);
    expect(splitBriefing(`개요\n---\n${issue(1)}`)).toHaveLength(2);
  });

  it("구분 없는 짧은 안내는 한 말풍선이다", () => {
    const text = "안녕하세요. 오늘이나 이번 주 소식을 물어보세요.\n예: 오늘의 AI 트렌드를 알려줘.";
    expect(splitBriefing(text)).toEqual([text]);
  });

  it("문장 안의 하이픈, 날짜 하이픈, 요약의 (01, 02)는 경계가 아니다", () => {
    const text = "조회 기간: 2026-12-09 ~ 2026-12-10\nA - B 비교와 (01, 02) 언급 --- 문장 중간";
    expect(splitBriefing(text)).toEqual([text]);
  });

  it("구분선이 없어도 줄 시작의 '번호. [분류]' 제목 앞에서 나눈다", () => {
    const text = `개요 제목\n요약\n${issue(1)}\n${issue(2)}`;
    expect(splitBriefing(text)).toEqual(["개요 제목\n요약", issue(1), issue(2)]);
  });

  it("구분선이 없고 개요도 없으면 개요를 합성하지 않는다", () => {
    const text = `${issue(1)}\n${issue(2)}`;
    expect(splitBriefing(text)).toEqual([issue(1), issue(2)]);
  });

  it("분류 없이 번호만 있는 줄은 경계로 보지 않는다", () => {
    const text = "추천 순서\n01. 첫째\n02. 둘째";
    expect(splitBriefing(text)).toEqual([text]);
  });

  it("번호를 새로 매기거나 순서를 바꾸지 않는다", () => {
    const text = `개요\n---\n${issue(3)}\n---\n${issue(1)}`;
    const blocks = splitBriefing(text);
    expect(blocks[1].startsWith("03.")).toBe(true);
    expect(blocks[2].startsWith("01.")).toBe(true);
  });

  it("빈 문자열이나 공백뿐인 응답은 빈 배열이다", () => {
    expect(splitBriefing("")).toEqual([]);
    expect(splitBriefing(" \n\r\n ")).toEqual([]);
  });
});
