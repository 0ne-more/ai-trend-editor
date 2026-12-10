// 키(IP)별 고정 창 요청 제한. 서버 인스턴스 메모리 기준이며 MVP의 남용 방지용이다.

interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  now?: () => number;
}

interface Window {
  startedAt: number;
  count: number;
}

export interface RateLimiter {
  check: (key: string) => boolean;
}

export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimiterOptions): RateLimiter {
  const windows = new Map<string, Window>();

  return {
    check(key) {
      const current = now();
      const existing = windows.get(key);
      const window: Window =
        existing && current - existing.startedAt < windowMs
          ? { ...existing, count: existing.count + 1 }
          : { startedAt: current, count: 1 };
      windows.set(key, window);
      return window.count <= limit;
    },
  };
}
