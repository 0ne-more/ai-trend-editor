// 대기 표시: 점 세 개(실제 메시지가 아니므로 날짜·시각을 만들지 않는다). 30초 이상이면 지연 안내.
import { AgentRow } from "./AgentRow";
import styles from "./Message.module.css";

export function TypingIndicator({ slow }: { slow: boolean }) {
  return (
    <AgentRow>
      <div className={`${styles.bubble} ${styles.agentBubble} ${styles.withTail} ${styles.typingBubble}`}>
        <span className={styles.dots} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        {slow && <p className={styles.slowNotice}>브리핑을 준비하고 있어요. 조금 더 걸릴 수 있습니다.</p>}
      </div>
    </AgentRow>
  );
}
