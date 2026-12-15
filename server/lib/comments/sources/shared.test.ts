import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { closeQuietly, delay, remember } from "./shared.ts";

describe("remember", () => {
  it("上限 2000 以内では何も捨てない", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2_000; i++) {
      remember(seen, String(i));
    }
    assert.equal(seen.size, 2_000);
  });

  it("2000 を超えたら古いものから 1000 まで捨てる", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2_001; i++) {
      remember(seen, String(i));
    }
    assert.equal(seen.size, 1_000);
    assert.equal(seen.has("1000"), false);
    assert.equal(seen.has("1001"), true);
    assert.equal(seen.has("2000"), true);
  });
});

describe("closeQuietly", () => {
  it("close を呼ぶ", () => {
    let closed = false;
    closeQuietly({
      close: () => {
        closed = true;
      },
    });
    assert.equal(closed, true);
  });

  it("close の例外を握る", () => {
    assert.doesNotThrow(() =>
      closeQuietly({
        close: () => {
          throw new Error("already closed");
        },
      }),
    );
  });

  it("null / undefined を許す", () => {
    assert.doesNotThrow(() => closeQuietly(null));
    assert.doesNotThrow(() => closeQuietly(undefined));
  });
});

describe("delay", () => {
  it("abort で早期解決する", async () => {
    const controller = new AbortController();
    const promise = delay(60_000, controller.signal).then(() => "resolved");
    let timer: NodeJS.Timeout | undefined;
    const guard = new Promise<string>((resolve) => {
      timer = setTimeout(() => resolve("timeout"), 1_000);
    });
    controller.abort();
    try {
      assert.equal(await Promise.race([promise, guard]), "resolved");
    } finally {
      clearTimeout(timer);
    }
  });
});
