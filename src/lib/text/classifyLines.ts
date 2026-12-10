// 말풍선 한 블록의 줄을 시각 위계(제목·소제목·본문·메타)로 분류한다.
// 문구는 바꾸지 않고, 마크다운 제목 기호(#)만 떼어 낸다.

export type LineKind = "title" | "subtitle" | "body" | "meta" | "blank";

export interface ClassifiedLine {
  kind: LineKind;
  text: string;
}

const META_PREFIX = /^(조회 기간|핵심 이슈|게시일|출처)\s*[:：]/;
const MARKDOWN_HEADING = /^#{1,6}\s+(.*)$/;
const TITLE_MAX_LENGTH = 80;

// 첫 줄은 바로 다음 줄이 일반 텍스트로 이어질 때만 제목으로 본다.
const startsStructuredBlock = (next: string | undefined): boolean =>
  next !== undefined && next.trim().length > 0 && !MARKDOWN_HEADING.test(next.trim());

function classifyLine(line: string, index: number, next: string | undefined): ClassifiedLine {
  const trimmed = line.trim();
  if (trimmed.length === 0) return { kind: "blank", text: "" };

  const heading = MARKDOWN_HEADING.exec(trimmed);
  if (heading) {
    return { kind: index === 0 ? "title" : "subtitle", text: heading[1].trim() };
  }
  if (META_PREFIX.test(trimmed)) return { kind: "meta", text: trimmed };
  if (index === 0 && startsStructuredBlock(next) && trimmed.length <= TITLE_MAX_LENGTH) {
    return { kind: "title", text: trimmed };
  }
  return { kind: "body", text: trimmed };
}

export function classifyLines(block: string): ClassifiedLine[] {
  const lines = block.split("\n");
  return lines.map((line, index) => classifyLine(line, index, lines[index + 1]));
}
