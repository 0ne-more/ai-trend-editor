// 말풍선 본문 렌더링: 줄 위계(제목·메타·본문) + 제한된 인라인 마크다운.
// HTML을 직접 주입하지 않고 React 요소로만 만든다(XSS 방지).
import { linkSources } from "@/lib/briefing/linkSources";
import { classifyLines, type ClassifiedLine } from "@/lib/text/classifyLines";
import { tokenizeInline } from "@/lib/text/linkify";
import styles from "./Message.module.css";

const LINE_CLASS: Record<ClassifiedLine["kind"], string> = {
  title: styles.lineTitle,
  subtitle: styles.lineSubtitle,
  body: styles.lineBody,
  meta: styles.lineMeta,
  blank: styles.lineBlank,
};

function InlineText({ text }: { text: string }) {
  return (
    <>
      {tokenizeInline(text).map((token, index) => {
        if (token.type === "link") {
          return (
            <a key={index} className={styles.link} href={token.href} target="_blank" rel="noopener noreferrer">
              {token.text}
              <span className="sr-only"> (새 창에서 열림)</span>
            </a>
          );
        }
        if (token.type === "strong") return <strong key={index}>{token.text}</strong>;
        return <span key={index}>{token.text}</span>;
      })}
    </>
  );
}

export function BubbleContent({ block: raw, structured }: { block: string; structured: boolean }) {
  // '출처: 이름'에 응답 안의 원문 주소가 있으면 링크로 연결한다.
  const block = linkSources(raw);
  if (!structured) {
    return (
      <p className={styles.plainText}>
        {block.split("\n").map((line, index, all) => (
          <span key={index}>
            <InlineText text={line} />
            {index < all.length - 1 && <br />}
          </span>
        ))}
      </p>
    );
  }
  return (
    <div className={styles.structured}>
      {classifyLines(block).map((line, index) =>
        line.kind === "blank" ? (
          <div key={index} className={LINE_CLASS.blank} aria-hidden="true" />
        ) : (
          <p key={index} className={LINE_CLASS[line.kind]}>
            <InlineText text={line.text} />
          </p>
        ),
      )}
    </div>
  );
}
