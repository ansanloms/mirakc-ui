import assert from "node:assert/strict";
import { test } from "node:test";
import { parseServiceId } from "./service-id.ts";

test("parseServiceId: 安全な整数は数値にする", () => {
  assert.equal(parseServiceId("3273601024"), 3273601024);
});

for (const raw of ["abc", "../channels", "1.5", "Infinity", "9007199254740993", undefined]) {
  test(`parseServiceId: ${String(raw)} は null`, () => {
    assert.equal(parseServiceId(raw), null);
  });
}
