// 메시지 목록에 KST 날짜 칩을 끼워 넣은 렌더링 목록을 만든다.
// 칩은 첫 실제 메시지 앞, 그리고 직전 실제 메시지와 KST 날짜가 바뀔 때만 한 번.
import { formatDateChip, kstDateKey } from "@/lib/time/kst";
import type { ChatMessage } from "./types";

export type TimelineItem =
  | { type: "date"; key: string; label: string; iso: string }
  | { type: "message"; key: string; dateKey: string; message: ChatMessage };

export function buildTimeline(messages: readonly ChatMessage[]): TimelineItem[] {
  return messages.reduce<{ items: TimelineItem[]; lastKey: string | null }>(
    ({ items, lastKey }, message) => {
      const dateKey = kstDateKey(message.createdAt);
      const chip: TimelineItem[] =
        dateKey === lastKey
          ? []
          : [{ type: "date", key: `date-${dateKey}`, label: formatDateChip(message.createdAt), iso: message.createdAt }];
      return {
        items: [...items, ...chip, { type: "message", key: message.id, dateKey, message }],
        lastKey: dateKey,
      };
    },
    { items: [], lastKey: null },
  ).items;
}
