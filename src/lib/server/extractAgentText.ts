// 빌더 응답에서 실제 답변 텍스트만 꺼낸다.
// 빌더는 Langflow 계열 run API 형식을 따르므로 알려진 경로를 차례로 시도한다.

type Getter = (body: unknown) => unknown;

const get = (value: unknown, path: readonly (string | number)[]): unknown =>
  path.reduce<unknown>((current, key) => {
    if (current === null || typeof current !== "object") return undefined;
    return (current as Record<string | number, unknown>)[key];
  }, value);

const FIRST_OUTPUT = ["outputs", 0, "outputs", 0] as const;

const CANDIDATES: readonly Getter[] = [
  (b) => get(b, [...FIRST_OUTPUT, "results", "message", "text"]),
  (b) => get(b, [...FIRST_OUTPUT, "results", "message", "data", "text"]),
  (b) => get(b, [...FIRST_OUTPUT, "messages", 0, "message"]),
  (b) => get(b, [...FIRST_OUTPUT, "artifacts", "message"]),
  (b) => get(b, ["output"]),
  (b) => get(b, ["text"]),
  (b) => get(b, ["result"]),
  (b) => get(b, ["answer"]),
  (b) => b,
];

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export function extractAgentText(body: unknown): string | null {
  const found = CANDIDATES.map((candidate) => candidate(body)).find(isNonEmptyString);
  return found ?? null;
}
