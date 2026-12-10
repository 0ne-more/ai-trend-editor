import { describe, expect, it } from "vitest";
import { extractAgentText } from "./extractAgentText";

describe("extractAgentText", () => {
  it("Langflow 형식의 results.message.text를 꺼낸다", () => {
    const body = {
      session_id: "s",
      outputs: [{ inputs: { input_value: "질문" }, outputs: [{ results: { message: { text: "답변" } } }] }],
    };
    expect(extractAgentText(body)).toBe("답변");
  });

  it("results.message.data.text 형식도 지원한다", () => {
    const body = { outputs: [{ outputs: [{ results: { message: { data: { text: "답변2" } } } }] }] };
    expect(extractAgentText(body)).toBe("답변2");
  });

  it("messages[0].message와 artifacts.message 형식도 지원한다", () => {
    expect(extractAgentText({ outputs: [{ outputs: [{ messages: [{ message: "m" }] }] }] })).toBe("m");
    expect(extractAgentText({ outputs: [{ outputs: [{ artifacts: { message: "a" } }] }] })).toBe("a");
  });

  it("최상위 output/text/result/answer 문자열을 지원한다", () => {
    expect(extractAgentText({ output: "o" })).toBe("o");
    expect(extractAgentText({ text: "t" })).toBe("t");
    expect(extractAgentText({ result: "r" })).toBe("r");
    expect(extractAgentText({ answer: "an" })).toBe("an");
  });

  it("응답 자체가 문자열이면 그대로 쓴다", () => {
    expect(extractAgentText("평문 답변")).toBe("평문 답변");
  });

  it("답변을 찾지 못하거나 빈 문자열이면 null이다", () => {
    expect(extractAgentText({ foo: 1 })).toBeNull();
    expect(extractAgentText(null)).toBeNull();
    expect(extractAgentText({ text: "   " })).toBeNull();
    expect(extractAgentText({ outputs: [] })).toBeNull();
  });
});
