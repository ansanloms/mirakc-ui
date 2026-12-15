import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PC_MEDIA_QUERY } from "./media-query.ts";

describe("PC_MEDIA_QUERY", () => {
  it("media.css の @custom-media --pc の境目と一致する", () => {
    const css = readFileSync(join(import.meta.dirname, "../assets/styles/media.css"), "utf8");
    const match = css.match(/@custom-media\s+--pc\s+\(width\s*>=\s*([^)\s]+)\)\s*;/);
    expect(match).not.toBeNull();
    expect(PC_MEDIA_QUERY).toBe(`(min-width: ${match![1]})`);
  });
});
