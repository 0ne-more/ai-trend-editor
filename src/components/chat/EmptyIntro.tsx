// 첫 방문 안내. 첫 질문을 보내면 사라진다. 날짜나 가짜 메시지는 넣지 않는다.
import { AgentAvatar } from "./AgentAvatar";
import styles from "./ChatRoom.module.css";

export function EmptyIntro() {
  return (
    <div className={styles.intro}>
      <AgentAvatar size={64} />
      <h1 className={styles.introTitle}>AI Trend Editor</h1>
      <p className={styles.introText}>
        오늘이나 이번 주 소식은 아래 버튼을 누르세요.
        <br />
        관심 있는 AI 주제는 직접 물어보세요.
      </p>
    </div>
  );
}
