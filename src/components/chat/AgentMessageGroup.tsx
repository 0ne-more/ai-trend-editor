// 한 응답의 말풍선 묶음. 드러난 블록만 렌더링하고(빈 자리 없음),
// 시각은 묶음의 마지막 말풍선 오른쪽 아래에 한 번만 둔다.
import { formatMessageTime } from "@/lib/time/kst";
import type { AgentMessage } from "@/lib/chat/types";
import { AgentRow } from "./AgentRow";
import { BubbleContent } from "./BubbleContent";
import styles from "./Message.module.css";

export function AgentMessageGroup({ message }: { message: AgentMessage }) {
  const visible = message.blocks.slice(0, message.revealed);
  const isBriefing = message.blocks.length > 1;
  const lastIndex = message.blocks.length - 1;

  return (
    <AgentRow iso={message.createdAt} wide={isBriefing}>
      <div className={styles.bubbleStack}>
        {visible.map((block, index) => (
          <div key={index} className={styles.bubbleLine}>
            <div
              className={`${styles.bubble} ${styles.agentBubble} ${index === 0 ? styles.withTail : ""} ${styles.appear}`}
            >
              <BubbleContent block={block} structured={block.includes("\n")} />
            </div>
            {index === lastIndex && (
              <time className={styles.time} dateTime={message.createdAt}>
                {formatMessageTime(message.createdAt)}
              </time>
            )}
          </div>
        ))}
      </div>
    </AgentRow>
  );
}
