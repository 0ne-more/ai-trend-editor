import { describe, expect, it } from "vitest";
import { createInflightRegistry } from "./inflight";

describe("createInflightRegistry", () => {
  it("같은 요청 식별자가 진행 중이면 작업을 한 번만 실행하고 결과를 공유한다", async () => {
    const registry = createInflightRegistry<string>();
    let calls = 0;
    let resolve: (v: string) => void = () => {};
    const task = () => {
      calls += 1;
      return new Promise<string>((r) => (resolve = r));
    };
    const first = registry.run("r1", task);
    const second = registry.run("r1", task);
    resolve("결과");
    await expect(first).resolves.toBe("결과");
    await expect(second).resolves.toBe("결과");
    expect(calls).toBe(1);
  });

  it("끝난 요청은 다시 실행할 수 있다(재시도)", async () => {
    const registry = createInflightRegistry<number>();
    let calls = 0;
    await registry.run("r1", async () => ++calls);
    await registry.run("r1", async () => ++calls);
    expect(calls).toBe(2);
  });

  it("실패한 요청도 목록에서 지운다", async () => {
    const registry = createInflightRegistry<number>();
    await expect(registry.run("r1", async () => Promise.reject(new Error("x")))).rejects.toThrow("x");
    await expect(registry.run("r1", async () => 1)).resolves.toBe(1);
  });
});
