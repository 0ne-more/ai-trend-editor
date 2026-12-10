import { formatMessageTime } from "@/lib/time/kst";
import type { UserMessage } from "@/lib/chat/types";
import styles from "./Message.module.css";

export function UserMessageRow({ message }: { message: UserMessage }) {
  const time = formatMessageTime(message.createdAt);
  return (
    <div className={styles.userRow} data-message-iso={message.createdAt}>
      <time className={styles.time} dateTime={message.createdAt}>
        {time}
      </time>
      <div className={`${styles.bubble} ${styles.userBubble} ${styles.appear}`}>
        <p className={styles.plainText}>{message.text}</p>
      </div>
    </div>
  );
}
