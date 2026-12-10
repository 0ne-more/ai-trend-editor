// /api/chat 요청 본문 검증(시스템 경계).
import { z } from "zod";

export const MAX_MESSAGE_LENGTH = 1000;

const chatRequestSchema = z.object({
  requestId: z.uuid(),
  message: z
    .string()
    .max(MAX_MESSAGE_LENGTH)
    .refine((value) => value.trim().length > 0, "빈 질문은 보낼 수 없습니다."),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export type ParseResult = { ok: true; value: ChatRequest } | { ok: false; error: string };

export function parseChatRequest(input: unknown): ParseResult {
  const result = chatRequestSchema.safeParse(input);
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, error: result.error.issues[0]?.message ?? "잘못된 요청입니다." };
}
