// 진행 중인 동일 요청(같은 requestId)이 중복 실행되지 않도록 결과를 공유한다.

export interface InflightRegistry<T> {
  run: (key: string, task: () => Promise<T>) => Promise<T>;
}

export function createInflightRegistry<T>(): InflightRegistry<T> {
  const running = new Map<string, Promise<T>>();

  return {
    run(key, task) {
      const existing = running.get(key);
      if (existing) return existing;
      const promise = task().finally(() => running.delete(key));
      running.set(key, promise);
      return promise;
    },
  };
}
