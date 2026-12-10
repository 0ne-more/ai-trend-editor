// 서비스 자체 프로필 아이콘(둥근 사각형). 외부 브랜드 자산을 쓰지 않는다.
interface Props {
  size?: number;
  className?: string;
}

export function AgentAvatar({ size = 34, className }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="AI Trend Editor 프로필"
    >
      <rect width="64" height="64" rx="18" fill="#1F3A4D" />
      <rect x="14" y="18" width="26" height="4" rx="2" fill="#ABC1D1" />
      <rect x="14" y="28" width="20" height="4" rx="2" fill="#ABC1D1" />
      <rect x="14" y="38" width="14" height="4" rx="2" fill="#ABC1D1" />
      <path d="M45 14 L48 23 L57 26 L48 29 L45 38 L42 29 L33 26 L42 23 Z" fill="#FDE500" />
    </svg>
  );
}
