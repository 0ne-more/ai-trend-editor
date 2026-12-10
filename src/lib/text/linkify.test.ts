import { describe, expect, it } from "vitest";
import { tokenizeInline } from "./linkify";

describe("tokenizeInline", () => {
  it("일반 텍스트는 그대로 하나의 토큰이다", () => {
    expect(tokenizeInline("안녕하세요")).toEqual([{ type: "text", text: "안녕하세요" }]);
  });

  it("HTTP(S) 주소를 링크로 만든다", () => {
    expect(tokenizeInline("원문 https://example.com/a?b=1 참고")).toEqual([
      { type: "text", text: "원문 " },
      { type: "link", text: "https://example.com/a?b=1", href: "https://example.com/a?b=1" },
      { type: "text", text: " 참고" },
    ]);
  });

  it("주소 끝의 문장부호와 닫는 괄호는 링크에서 뺀다", () => {
    expect(tokenizeInline("(https://example.com).")).toEqual([
      { type: "text", text: "(" },
      { type: "link", text: "https://example.com", href: "https://example.com" },
      { type: "text", text: ")." },
    ]);
  });

  it("마크다운 링크는 표시 문구와 주소를 함께 유지한다", () => {
    expect(tokenizeInline("출처: [구글 블로그](https://cloud.google.com/blog)")).toEqual([
      { type: "text", text: "출처: " },
      { type: "link", text: "구글 블로그", href: "https://cloud.google.com/blog" },
    ]);
  });

  it("이름에 괄호가 있는 마크다운 링크 여러 개를 각각 링크로 만든다", () => {
    const line =
      "출처: [Google Blog(Sundar Pichai)](https://blog.google/company-news/inside-google/message-ceo/gemini-agent-expansion/), " +
      "[Google Cloud Blog(Thomas Kurian)](https://cloud.google.com/blog/products/ai-machine-learning/whats-new-gemini-agent)";
    expect(tokenizeInline(line)).toEqual([
      { type: "text", text: "출처: " },
      {
        type: "link",
        text: "Google Blog(Sundar Pichai)",
        href: "https://blog.google/company-news/inside-google/message-ceo/gemini-agent-expansion/",
      },
      { type: "text", text: ", " },
      {
        type: "link",
        text: "Google Cloud Blog(Thomas Kurian)",
        href: "https://cloud.google.com/blog/products/ai-machine-learning/whats-new-gemini-agent",
      },
    ]);
  });

  it("프로토콜 없는 평문 도메인은 주소를 추측해 링크로 만들지 않는다", () => {
    expect(tokenizeInline("공개했습니다.cloud.google.com+1")).toEqual([
      { type: "text", text: "공개했습니다.cloud.google.com+1" },
    ]);
  });

  it("HTTP(S)가 아닌 스킴은 링크로 열지 않는다", () => {
    expect(tokenizeInline("[누르기](javascript:alert(1))")).toEqual([
      { type: "text", text: "[누르기](javascript:alert(1))" },
    ]);
  });

  it("**굵게** 표시를 강조 토큰으로 바꾼다", () => {
    expect(tokenizeInline("앞 **핵심** 뒤")).toEqual([
      { type: "text", text: "앞 " },
      { type: "strong", text: "핵심" },
      { type: "text", text: " 뒤" },
    ]);
  });
});
