// 타임라인(날짜 칩 + 메시지) 렌더링. 대기·실패 표시는 실제 메시지 뒤에 붙인다.
import type { TimelineItem } from "@/lib/chat/timeline";
import type { ChatState } from "@/lib/chat/types";
import { AgentMessageGroup } from "./AgentMessageGroup";
import { FailureNotice } from "./FailureNotice";
import { TypingIndicator } from "./TypingIndicator";
import { UserMessageRow } from "./UserMessageRow";
import styles from "./ChatRoom.module.css";

interface Props {
  timeline: TimelineItem[];
  pending: ChatState["pending"];
  failure: ChatState["failure"];
  onRetry: () => void;
}

export function MessageList({ timeline, pending, failure, onRetry }: Props) {
  return (
    <ol className={styles.messageList} aria-label="대화 내용">
      {timeline.map((item) => (
        <li key={item.key} className={item.type === "date" ? styles.dateItem : styles.messageItem}>
          {item.type === "date" ? (
            <span className={styles.dateChip}>{item.label}</span>
          ) : item.message.role === "user" ? (
            <UserMessageRow message={item.message} />
          ) : (
            <AgentMessageGroup message={item.message} />
          )}
        </li>
      ))}
      {pending && (
        <li className={styles.messageItem}>
          <TypingIndicator slow={pending.slow} />
        </li>
      )}
      {failure && !pending && (
        <li className={styles.messageItem}>
          <FailureNotice onRetry={onRetry} />
        </li>
      )}
    </ol>
  );
}
