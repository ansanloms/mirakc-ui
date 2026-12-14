import assert from "node:assert/strict";
import { test } from "node:test";
import * as v from "valibot";
import { issueMessage } from "./common.ts";
import { keywordRuleInputSchema, requestPostKeywordRulesSchema } from "./keyword-rules.ts";

function pathOf(schema: Parameters<typeof v.safeParse>[0], value: unknown): string | undefined {
  const result = v.safeParse(schema, value);
  if (result.success) {
    return undefined;
  }
  return result.issues[0].path?.map((p) => String(p.key)).join(".");
}

test("keywordRuleInputSchema: keyword を trim する", () => {
  const result = v.safeParse(keywordRuleInputSchema, { keyword: "  サッカー  " });
  assert.ok(result.success);
  assert.equal(result.output.keyword, "サッカー");
});

test("keywordRuleInputSchema: 空の keyword は path keyword", () => {
  for (const keyword of ["", "   "]) {
    const result = v.safeParse(keywordRuleInputSchema, { keyword });
    assert.ok(!result.success, keyword);
    assert.equal(issueMessage(result.issues), "keyword: must be a non-empty string");
  }
});

test("keywordRuleInputSchema: 実在しない日付は path from / to", () => {
  assert.equal(
    pathOf(keywordRuleInputSchema, { keyword: "x", from: "2026-02-30T00:00:00+09:00" }),
    "from",
  );
  assert.equal(
    pathOf(keywordRuleInputSchema, { keyword: "x", to: "2026-13-01T00:00:00+09:00" }),
    "to",
  );
});

test("keywordRuleInputSchema: from が to より後なら path to", () => {
  const result = v.safeParse(keywordRuleInputSchema, {
    keyword: "x",
    from: "2026-01-02T00:00:00+09:00",
    to: "2026-01-01T23:59:59+09:00",
  });
  assert.ok(!result.success);
  assert.equal(issueMessage(result.issues), "to: must not be before from");
});

test("keywordRuleInputSchema: 同日・片方だけの期間は通る", () => {
  assert.ok(
    v.safeParse(keywordRuleInputSchema, {
      keyword: "x",
      from: "2026-01-01T00:00:00+09:00",
      to: "2026-01-01T23:59:59+09:00",
    }).success,
  );
  assert.ok(
    v.safeParse(keywordRuleInputSchema, { keyword: "x", from: "2026-01-01T00:00:00+09:00" })
      .success,
  );
});

test("requestPostKeywordRulesSchema: intersect で包んでも検証と trim が効く", () => {
  const bad = v.safeParse(requestPostKeywordRulesSchema, { keyword: " " });
  assert.ok(!bad.success);
  const ok = v.safeParse(requestPostKeywordRulesSchema, { keyword: " a " });
  assert.ok(ok.success);
  assert.equal(ok.output.keyword, "a");
  const period = v.safeParse(requestPostKeywordRulesSchema, {
    keyword: "x",
    from: "2026-01-02T00:00:00+09:00",
    to: "2026-01-01T00:00:00+09:00",
  });
  assert.ok(!period.success);
});
