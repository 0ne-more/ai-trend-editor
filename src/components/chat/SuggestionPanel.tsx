// 입력창 바로 위 추천 질문 패널. 누른 문장 전체가 즉시 전송된다(입력창에 채우지 않음).
import styles from "./BottomDock.module.css";

export const SUGGESTIONS = [
  "오늘의 AI 트렌드와 주요 이슈를 알려줘.",
  "이번 주 AI 트렌드와 주요 이슈를 종합적으로 정리해줘.",
] as const;

interface Props {
  id: string;
  disabled: boolean;
  onSelect: (text: string) => void;
}

export function SuggestionPanel({ id, disabled, onSelect }: Props) {
  return (
    <ul id={id} className={styles.suggestions} aria-label="추천 질문">
      {SUGGESTIONS.map((text) => (
        <li key={text}>
          <button
            type="button"
            className={styles.suggestion}
            aria-disabled={disabled}
            onClick={() => {
              if (!disabled) onSelect(text);
            }}
          >
            {text}
          </button>
        </li>
      ))}
    </ul>
  );
}
