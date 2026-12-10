// 제한된 마크다운 인라인 토큰화: [문구](http(s)://...), 맨 HTTP(S) 주소, **굵게**.
// HTTP(S)가 아닌 주소는 링크로 열지 않고, 프로토콜 없는 평문 도메인은 추측하지 않는다.

export type InlineToken =
  | { type: "text"; text: string }
  | { type: "link"; text: string; href: string }
  | { type: "strong"; text: string };

const MARKDOWN_LINK = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/;
const BARE_URL = /https?:\/\/[^\s<>"'\]]+/;
const STRONG = /\*\*([^*\n]+)\*\*/;

// 주소 끝에 붙은 문장부호·닫는 괄호는 링크에서 제외한다.
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"’”。、]+$/;

const isHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

interface Match {
  index: number;
  length: number;
  token: InlineToken;
}

function findMarkdownLink(text: string): Match | null {
  const m = MARKDOWN_LINK.exec(text);
  if (!m || !isHttpUrl(m[2])) return null;
  return { index: m.index, length: m[0].length, token: { type: "link", text: m[1], href: m[2] } };
}

function findBareUrl(text: string): Match | null {
  const m = BARE_URL.exec(text);
  if (!m) return null;
  const url = m[0].replace(TRAILING_PUNCTUATION, "");
  if (!isHttpUrl(url)) return null;
  return { index: m.index, length: url.length, token: { type: "link", text: url, href: url } };
}

function findStrong(text: string): Match | null {
  const m = STRONG.exec(text);
  if (!m) return null;
  return { index: m.index, length: m[0].length, token: { type: "strong", text: m[1] } };
}

function earliest(text: string): Match | null {
  return [findMarkdownLink(text), findBareUrl(text), findStrong(text)]
    .filter((m): m is Match => m !== null)
    .reduce<Match | null>((best, m) => (best === null || m.index < best.index ? m : best), null);
}

/** 한 줄의 텍스트를 렌더링용 토큰 배열로 바꾼다. */
export function tokenizeInline(line: string): InlineToken[] {
  const match = earliest(line);
  if (match === null) {
    return line.length > 0 ? [{ type: "text", text: line }] : [];
  }
  const before = line.slice(0, match.index);
  const after = line.slice(match.index + match.length);
  return [
    ...(before.length > 0 ? [{ type: "text", text: before } as InlineToken] : []),
    match.token,
    ...tokenizeInline(after),
  ];
}
