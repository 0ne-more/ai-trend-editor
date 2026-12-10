// 모든 대화 날짜·시각은 Asia/Seoul 기준으로 표시한다. 원본은 UTC ISO 8601.
const TIME_ZONE = "Asia/Seoul";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

interface KstParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number;
}

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  weekday: "short",
  hourCycle: "h23",
});

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
};

function toKstParts(iso: string): KstParts {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`잘못된 시각 값입니다: ${iso}`);
  }
  const map = Object.fromEntries(
    partsFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    weekday: WEEKDAY_INDEX[map.weekday],
  };
}

/** KST 날짜 묶음 키. 예: "2026-12-10" */
export function kstDateKey(iso: string): string {
  const { year, month, day } = toKstParts(iso);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** 대화 가운데 날짜 칩. 예: "2026년 12월 10일 목요일" */
export function formatDateChip(iso: string): string {
  const { year, month, day, weekday } = toKstParts(iso);
  return `${year}년 ${month}월 ${day}일 ${WEEKDAYS[weekday]}요일`;
}

/** 스크롤 중 우측 작은 칩. 예: "12. 10. 목" */
export function formatScrollChip(iso: string): string {
  const { month, day, weekday } = toKstParts(iso);
  return `${month}. ${day}. ${WEEKDAYS[weekday]}`;
}

/** 말풍선 바깥 시각. 12시간제, 분 두 자리. 정오=오후 12:00, 자정=오전 12:00 */
export function formatMessageTime(iso: string): string {
  const { hour, minute } = toKstParts(iso);
  const period = hour < 12 ? "오전" : "오후";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${period} ${hour12}:${String(minute).padStart(2, "0")}`;
}
