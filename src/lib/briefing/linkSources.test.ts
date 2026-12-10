import { describe, expect, it } from "vitest";
import { linkSources } from "./linkSources";
import { SAMPLE_BRIEFING, SAMPLE_BRIEFING_WITH_SOURCES } from "./sampleBriefing";
import { splitBriefing } from "./splitBriefing";

const URL_A = "https://cloud.google.com/blog/products/ai";
const URL_B = "https://about.fb.com/ko/news/";

describe("linkSources", () => {
  it("'출처: 이름 (URL)'은 이름을 원문 링크로 바꾸고 주소 원문은 감춘다", () => {
    const block = `01. 제목\n본문\n게시일: 2026-12-10 | 출처: 구글 클라우드 공식 블로그 (${URL_A})`;
    expect(linkSources(block).split("\n").at(-1)).toBe(
      `게시일: 2026-12-10 | 출처: [구글 클라우드 공식 블로그](${URL_A})`,
    );
  });

  it("'출처: 이름 URL'(괄호 없음)도 같은 방식으로 처리한다", () => {
    expect(linkSources(`출처: 메타 한국 뉴스룸 ${URL_B}`)).toBe(`출처: [메타 한국 뉴스룸](${URL_B})`);
  });

  it("출처 이름만 있으면 같은 말풍선의 원문 URL을 연결하고 본문 링크는 유지한다", () => {
    const block = `01. 제목\n본문 원문: ${URL_A}\n게시일: 2026-12-10 | 출처: 구글 클라우드 공식 블로그`;
    const lines = linkSources(block).split("\n");
    expect(lines[1]).toBe(`본문 원문: ${URL_A}`);
    expect(lines[2]).toBe(`게시일: 2026-12-10 | 출처: [구글 클라우드 공식 블로그](${URL_A})`);
  });

  it("본문의 마크다운 링크 주소도 출처에 연결한다", () => {
    const block = `본문 [기사](${URL_B})\n출처: 메타 한국 뉴스룸`;
    expect(linkSources(block).split("\n")[1]).toBe(`출처: [메타 한국 뉴스룸](${URL_B})`);
  });

  it("이미 마크다운 링크인 출처는 바꾸지 않는다", () => {
    const block = `출처: [구글 블로그](${URL_A})`;
    expect(linkSources(block)).toBe(block);
  });

  it("출처가 여러 개이고 URL 수가 같으면 순서대로 짝짓는다", () => {
    const block = `본문 ${URL_A} ${URL_B}\n출처: 구글 블로그, 메타 뉴스룸`;
    expect(linkSources(block).split("\n")[1]).toBe(`출처: [구글 블로그](${URL_A}), [메타 뉴스룸](${URL_B})`);
  });

  it("출처가 여러 개인데 URL 수가 다르면 추측하지 않고 그대로 둔다", () => {
    const block = `본문 ${URL_A}\n출처: 구글 블로그, 메타 뉴스룸`;
    expect(linkSources(block)).toBe(block);
  });

  it("평문 도메인(cloud.google.com+1)만 있으면 주소를 추측해 링크로 만들지 않는다", () => {
    const blocks = splitBriefing(SAMPLE_BRIEFING);
    blocks.forEach((block) => expect(linkSources(block)).toBe(block));
  });

  it("HTTP(S)가 아닌 주소는 쓰지 않는다", () => {
    const block = "출처: 이상한 곳 (javascript:alert(1))";
    expect(linkSources(block)).toBe(block);
  });

  it("주소 끝 문장부호는 링크에서 뺀다", () => {
    expect(linkSources(`출처: 구글 블로그 ${URL_A}.`)).toBe(`출처: [구글 블로그](${URL_A})`);
  });

  it("출처 뒤에 다른 메타 항목이 이어져도 출처 구간만 바꾼다", () => {
    const block = `본문 ${URL_A}\n출처: 구글 블로그 | 게시일: 2026-12-10`;
    expect(linkSources(block).split("\n")[1]).toBe(`출처: [구글 블로그](${URL_A}) | 게시일: 2026-12-10`);
  });

  it("목업 데모 응답의 세 이슈 출처가 모두 링크가 되고 개요는 그대로다", () => {
    const blocks = splitBriefing(SAMPLE_BRIEFING_WITH_SOURCES).map(linkSources);
    expect(blocks).toHaveLength(4);
    expect(blocks[0]).not.toContain("](");
    expect(blocks[1]).toContain("출처: [구글 클라우드 공식 블로그](https://cloud.google.com/blog)");
    expect(blocks[2]).toContain("출처: [메타 한국 뉴스룸](https://about.fb.com/ko/news/)");
    expect(blocks[3]).toContain("출처: [미국 증권거래위원회 공시](https://www.sec.gov/)");
  });

  it("출처 줄이 없으면 그대로 둔다", () => {
    const block = `본문 ${URL_A}`;
    expect(linkSources(block)).toBe(block);
  });
});
