// 브리핑 한 건을 말풍선 단위(개요 + 이슈별)로 나눈다. 기획서 4.1절 규칙.

// 단독 줄에 있는 세 하이픈만 경계로 본다(앞뒤 공백 허용).
const SEPARATOR_LINE = /^[ \t]*---[ \t]*$/;
// 구분선이 없을 때의 보조 경계(줄 시작 기준):
// - "01. [분류] 제목"
// - 마크다운 제목 + 번호 "## 01. 분류 제목" (실제 에이전트 출력 형식)
const ISSUE_TITLE_LINE = /^[ \t]*(?:\d{1,2}\.[ \t]*\[[^\]\n]+\][ \t]*\S|#{1,6}[ \t]+\d{1,2}\.[ \t]+\S)/;

const normalizeNewlines = (text: string): string => text.replace(/\r\n?/g, "\n");

const trimBlock = (block: string): string => block.replace(/^\s*\n/, "").trim();

const nonEmpty = (blocks: readonly string[]): string[] =>
  blocks.map(trimBlock).filter((block) => block.length > 0);

const splitBySeparator = (lines: readonly string[]): string[] => {
  const groups = lines.reduce<string[][]>(
    (acc, line) =>
      SEPARATOR_LINE.test(line) ? [...acc, []] : [...acc.slice(0, -1), [...acc[acc.length - 1], line]],
    [[]],
  );
  return nonEmpty(groups.map((group) => group.join("\n")));
};

const splitByIssueTitle = (lines: readonly string[]): string[] => {
  const groups = lines.reduce<string[][]>(
    (acc, line) =>
      ISSUE_TITLE_LINE.test(line)
        ? [...acc, [line]]
        : [...acc.slice(0, -1), [...acc[acc.length - 1], line]],
    [[]],
  );
  return nonEmpty(groups.map((group) => group.join("\n")));
};

/**
 * 응답 원문을 말풍선 블록 배열로 나눈다.
 * - 1순위: 단독 줄의 `---`
 * - 2순위: 줄 시작의 "번호. [분류]" 또는 "## 번호." 이슈 제목
 * - 경계가 없거나 불확실하면 원문 한 덩어리
 * 원문 순서와 문구는 바꾸지 않는다.
 */
export function splitBriefing(raw: string): string[] {
  const text = normalizeNewlines(raw);
  if (text.trim().length === 0) return [];

  const lines = text.split("\n");
  if (lines.some((line) => SEPARATOR_LINE.test(line))) {
    return splitBySeparator(lines);
  }
  if (lines.some((line) => ISSUE_TITLE_LINE.test(line))) {
    return splitByIssueTitle(lines);
  }
  return [text.trim()];
}
