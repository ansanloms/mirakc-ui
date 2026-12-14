import type { KeywordRule, KeywordRuleInput } from "../lib/keyword-rules.ts";

export const keywordRuleInputExample: KeywordRuleInput = {
  keyword: "大相撲",
  from: "2026-01-01T00:00:00+09:00",
  to: "2026-01-31T23:59:59+09:00",
  channels: ["27"],
  genres: [1],
  enabled: true,
};

export const keywordRuleExample: KeywordRule = {
  id: "0f9a1b2c-3d4e-4f60-8182-93a4b5c6d7e8",
  ...keywordRuleInputExample,
  createdAt: 1767225600000,
};

export const stoppedKeywordRuleExample: KeywordRule = {
  id: "1a2b3c4d-5e6f-4081-92a3-b4c5d6e7f809",
  keyword: "紅白歌合戦",
  channels: [],
  genres: [],
  enabled: false,
  createdAt: 1767139200000,
};
