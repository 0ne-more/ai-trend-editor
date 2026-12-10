// 실패 안내. 재시도는 기존 질문에 연결되며 노란 말풍선을 복제하지 않는다. 자동 재호출 없음.
import { AgentRow } from "./AgentRow";
import styles from "./Message.module.css";

export function FailureNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <AgentRow>
      <div className={`${styles.bubble} ${styles.agentBubble} ${styles.withTail} ${styles.failureBubble}`}>
        <p className={styles.plainText}>응답을 받지 못했어요.</p>
        <button type="button" className={styles.retryButton} onClick={onRetry}>
          다시 시도
        </button>
      </div>
    </AgentRow>
  );
}
