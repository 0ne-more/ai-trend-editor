// 이슈 말풍선의 '출처: 이름'을 원문 링크([이름](URL))로 바꾼다.
// 응답에 실제 HTTP(S) 주소가 있을 때만 연결하며, 평문 도메인으로 주소를 추측하지 않는다.
import { tokenizeInline, type InlineToken } from "@/lib/text/linkify";

// "출처:" 앞부분, 출처 구간, 뒤따르는 " | 다른 항목"으로 나눈다.
const SOURCE_LINE = /^(.*?출처\s*[:：]\s*)(.*?)(\s*\|.*)?$/;
const NAME_SEPARATOR = /(\s*[,·]\s*)/;

type LinkToken = Extract<InlineToken, { type: "link" }>;

const isLink = (token: InlineToken): token is LinkToken => token.type === "link";
// 마크다운 링크는 표시 문구와 주소가 다르고, 맨 주소는 같다.
const isMarkdownLink = (token: LinkToken): boolean => token.text !== token.href;

const markdownLink = (name: string, href: string): string => `[${name}](${href})`;

function hrefsIn(lines: readonly string[]): string[] {
  const hrefs = lines.flatMap((line) => tokenizeInline(line).filter(isLink).map((t) => t.href));
  return [...new Set(hrefs)];
}

/** 출처 구간 안에 주소가 함께 있으면("이름 (URL)" / "이름 URL") 이름에 연결한다. */
function linkInlineUrl(segment: string, tokens: readonly InlineToken[]): string | null {
  const links = tokens.filter(isLink);
  if (links.length !== 1) return null;
  const name = tokens
    .filter((t) => t.type !== "link")
    .map((t) => t.text)
    .join("")
    .replace(/\(\s*\)/g, "")
    .replace(/[\s(),.;:]+$/, "")
    .trim();
  return name.length > 0 ? markdownLink(name, links[0].href) : segment;
}

/** 출처 이름만 있으면 같은 말풍선의 주소를 순서대로 연결한다(개수가 맞을 때만). */
function linkFromBlock(segment: string, hrefs: readonly string[]): string | null {
  const parts = segment.split(NAME_SEPARATOR);
  const isName = (part: string, index: number) => index % 2 === 0 && part.trim().length > 0;
  const nameCount = parts.filter(isName).length;
  const canPair = nameCount === 1 ? hrefs.length >= 1 : nameCount === hrefs.length;
  if (nameCount === 0 || !canPair) return null;

  return parts
    .map((part, index) => {
      if (!isName(part, index)) return part;
      const order = parts.slice(0, index).filter(isName).length;
      return markdownLink(part.trim(), hrefs[order]);
    })
    .join("");
}

function linkSegment(segment: string, otherLines: readonly string[]): string | null {
  if (segment.trim().length === 0) return null;
  const tokens = tokenizeInline(segment);
  const links = tokens.filter(isLink);
  if (links.some(isMarkdownLink)) return null; // 이미 링크
  if (links.length > 0) return linkInlineUrl(segment, tokens);
  return linkFromBlock(segment, hrefsIn(otherLines));
}

export function linkSources(block: string): string {
  const lines = block.split("\n");
  const sourceIndex = lines.findIndex((line) => SOURCE_LINE.test(line));
  if (sourceIndex === -1) return block;

  const [, head, segment, tail = ""] = SOURCE_LINE.exec(lines[sourceIndex]) ?? [];
  const otherLines = lines.filter((_, index) => index !== sourceIndex);
  const linked = linkSegment(segment, otherLines);
  if (linked === null || linked === segment) return block;

  return lines.map((line, index) => (index === sourceIndex ? `${head}${linked}${tail}` : line)).join("\n");
}
