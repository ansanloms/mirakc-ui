import { describe, expect, it } from "vitest";
import { ensureOk } from "./internal.ts";

describe("ensureOk", () => {
  it("ok の応答はそのまま返す", async () => {
    const res = Response.json({ a: 1 });
    expect(await ensureOk(res, "x")).toBe(res);
  });

  it("ok でない応答は label 付きのメッセージで throw する", async () => {
    await expect(ensureOk(new Response("ng", { status: 502 }), "foo-bar")).rejects.toThrow(
      "foo-bar api failed: 502",
    );
  });
});
