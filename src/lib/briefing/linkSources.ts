// 이슈 말풍선의 출처를 원문 링크로 바꾸고 한 줄로 모은다.
//   출처: 이름 · URL          →  출처: [이름](URL)
//   추가 출처: 이름 · URL     →  (위 줄에) , [이름](URL)   ※ 연달아 나오는 "출처:" 줄도 같다
// 응답에 실제 HTTP(S) 주소가 있을 때만 연결하며, 평문 도메인으로 주소를 추측하지 않는다.
import { tokenizeInline, type InlineToken } from "@/lib/text/linkify";

// "출처:" 앞부분, 출처 구간, 뒤따르는 " | 다른 항목"으로 나눈다. "추가 출처:"도 포함된다.
const SOURCE_LINE = /^(.*?출처\s*[:：]\s*)(.*?)(\s*\|.*)?$/;
const ADDITIONAL_SOURCE_LINE = /^\s*추가\s*출처\s*[:：]\s*(.*)$/;
// 줄 전체가 출처 항목인 줄("출처: …" 또는 "추가 출처: …"). 연달아 나오면 위 줄에 합친다.
const STANDALONE_SOURCE_LINE = /^\s*(?:추가\s*)?출처\s*[:：]\s*(.*)$/;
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

/** 링크를 뺀 나머지 글자에서 출처 이름만 남긴다. 이름 속 괄호("PBS News(AP)")는 보존한다. */
const cleanName = (text: string): string =>
  text
    .replace(/\(\s*\)/g, "") // "이름 (URL)"에서 남은 빈 괄호
    .replace(/[\s,.;:·•|–—-]+$/, "") // "이름 · URL"의 가운뎃점 등
    .replace(/\s*\($/, "")
    .trim();

/** 출처 구간 안에 주소가 함께 있으면("이름 (URL)" / "이름 · URL" / "이름 URL") 이름에 연결한다. */
function linkInlineUrl(segment: string, tokens: readonly InlineToken[]): string | null {
  const links = tokens.filter(isLink);
  if (links.length !== 1) return null;
  const name = cleanName(
    tokens
      .filter((t) => t.type !== "link")
      .map((t) => t.text)
      .join(""),
  );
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

function linkSegment(segment: string, hrefPool: readonly string[]): string | null {
  if (segment.trim().length === 0) return null;
  const tokens = tokenizeInline(segment);
  const links = tokens.filter(isLink);
  if (links.some(isMarkdownLink)) return null; // 이미 링크
  if (links.length > 0) return linkInlineUrl(segment, tokens);
  return linkFromBlock(segment, hrefPool);
}

function linkLine(line: string, hrefPool: readonly string[]): string {
  const [, head, segment, tail = ""] = SOURCE_LINE.exec(line) ?? [];
  if (head === undefined) return line;
  const linked = linkSegment(segment, hrefPool);
  return linked === null ? line : `${head}${linked}${tail}`;
}

/** 출처 줄 바로 다음에 오는 "출처:"·"추가 출처:" 줄을 위 줄 끝에 쉼표로 이어 붙인다. */
function mergeConsecutiveSources(lines: readonly string[]): string[] {
  return lines.reduce<string[]>((acc, line) => {
    const standalone = STANDALONE_SOURCE_LINE.exec(line);
    const previous = acc.at(-1);
    if (standalone && previous !== undefined && SOURCE_LINE.test(previous) && standalone[1].trim().length > 0) {
      return [...acc.slice(0, -1), `${previous}, ${standalone[1].trim()}`];
    }
    return [...acc, line];
  }, []);
}

export function linkSources(block: string): string {
  const lines = block.split("\n");
  const isSource = (line: string) => SOURCE_LINE.test(line);
  if (!lines.some(isSource)) return block;

  // 출처 이름만 있을 때 연결할 주소는 출처 줄이 아닌 본문에서만 찾는다.
  // '추가 출처'는 자기 줄의 주소만 쓴다(다른 출처의 주소를 가져오지 않도록).
  const bodyHrefs = hrefsIn(lines.filter((line) => !isSource(line)));
  const linked = lines.map((line) =>
    isSource(line) ? linkLine(line, ADDITIONAL_SOURCE_LINE.test(line) ? [] : bodyHrefs) : line,
  );
  return mergeConsecutiveSources(linked).join("\n");
}
