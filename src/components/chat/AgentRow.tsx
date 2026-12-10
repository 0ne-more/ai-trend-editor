// 에이전트 쪽 공통 틀: 왼쪽 프로필 + 이름 + 말풍선 열.
import type { ReactNode } from "react";
import { AgentAvatar } from "./AgentAvatar";
import styles from "./Message.module.css";

export const AGENT_NAME = "AI Trend Editor";

interface Props {
  children: ReactNode;
  iso?: string;
  wide?: boolean;
}

export function AgentRow({ children, iso, wide = false }: Props) {
  return (
    <div className={styles.agentRow} data-message-iso={iso}>
      <AgentAvatar className={styles.avatar} />
      <div className={`${styles.agentColumn} ${wide ? styles.agentColumnWide : ""}`}>
        <span className={styles.agentName}>{AGENT_NAME}</span>
        {children}
      </div>
    </div>
  );
}
