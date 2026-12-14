import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import RuleCard from "./RuleCard.tsx";
import type { KeywordRule } from "../../../lib/api/keyword-rules.ts";
import { sampleChannelGroups } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";

function ruleOf(overrides: Partial<KeywordRule> = {}): KeywordRule {
  return {
    id: "a",
    keyword: "ニュース",
    channels: [],
    genres: [],
    enabled: true,
    createdAt: 0,
    ...overrides,
  };
}

function setup(override: Partial<Parameters<typeof RuleCard>[0]> = {}) {
  const props = {
    rule: ruleOf(),
    channels: sampleChannelGroups,
    matchCount: 3,
    onToggle: vi.fn(),
    onEdit: vi.fn(),
    onRemove: vi.fn(),
    ...override,
  };
  return { ...render(<RuleCard {...props} />), props };
}

describe("RuleCard", () => {
  it("キーワードをかぎ括弧なしで表示する", () => {
    setup();
    expect(screen.getByText("ニュース")).toBeTruthy();
  });

  it("有効なら補足の文に一致件数を出す", () => {
    setup({ rule: ruleOf({ channels: ["27"] }) });
    expect(screen.getByText(`NHK総合・${t("keyword.card.matches", { count: 3 })}`)).toBeTruthy();
  });

  it("条件なしは「すべてのチャンネル」にする", () => {
    setup();
    expect(
      screen.getByText(
        `${t("keyword.card.allChannels")}・${t("keyword.card.matches", { count: 3 })}`,
      ),
    ).toBeTruthy();
  });

  it("停止中は補足の文に停止中を出し、一致件数を出さない", () => {
    setup({ rule: ruleOf({ enabled: false }) });
    expect(
      screen.getByText(`${t("keyword.card.allChannels")}・${t("keyword.card.off")}`),
    ).toBeTruthy();
    expect(screen.queryByText(new RegExp(t("keyword.card.matches", { count: 3 })))).toBeNull();
  });

  it("一致 0 件でも件数を出す", () => {
    setup({ matchCount: 0 });
    expect(screen.getByText(new RegExp(t("keyword.card.matches", { count: 0 })))).toBeTruthy();
  });

  it("期間・チャンネル・ジャンルを「・」でつなぐ", () => {
    setup({
      rule: ruleOf({
        from: "2026-01-01",
        to: "2026-01-31",
        channels: ["27"],
        genres: [0],
      }),
    });
    // リテラルで検証する: t() 同士の比較だと interpolation の HTML エスケープ
    // ("/" → &#x2F;) が双方に掛かって化けを検出できない。
    expect(
      screen.getByText(
        `1/1 〜 1/31・NHK総合・${t("genre.news")}・${t("keyword.card.matches", { count: 3 })}`,
      ),
    ).toBeTruthy();
  });

  it("複数チャンネルは「<並べ替え後の最初の局名> ほか N」にする", () => {
    setup({ rule: ruleOf({ channels: ["26", "27"] }) });
    expect(
      screen.getByText(`NHK総合 ほか 1・${t("keyword.card.matches", { count: 3 })}`),
    ).toBeTruthy();
  });

  it("一覧に無い局が混じっても、先頭は一覧にある局で、数は全件で作る", () => {
    setup({ rule: ruleOf({ channels: ["999", "26", "27"] }) });
    expect(
      screen.getByText(`NHK総合 ほか 2・${t("keyword.card.matches", { count: 3 })}`),
    ).toBeTruthy();
  });

  it("一覧にある局が 1 つでも、一覧に無い局を数に含める", () => {
    setup({ rule: ruleOf({ channels: ["999", "27"] }) });
    expect(
      screen.getByText(`NHK総合 ほか 1・${t("keyword.card.matches", { count: 3 })}`),
    ).toBeTruthy();
  });

  it("全部が一覧に無ければ生の id で同じ形にする", () => {
    setup({ rule: ruleOf({ channels: ["999", "998"] }) });
    expect(screen.getByText(`999 ほか 1・${t("keyword.card.matches", { count: 3 })}`)).toBeTruthy();
  });

  it("ジャンル同士は「、」でつなぐ", () => {
    setup({ rule: ruleOf({ genres: [0, 1] }) });
    expect(
      screen.getByText(
        `${t("genre.news")}、${t("genre.sports")}・${t("keyword.card.matches", { count: 3 })}`,
      ),
    ).toBeTruthy();
  });

  it("スイッチで onToggle が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("switch"));
    expect(props.onToggle).toHaveBeenCalledTimes(1);
  });

  it("編集ボタンで onEdit が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("keyword.card.edit")));
    expect(props.onEdit).toHaveBeenCalledTimes(1);
  });

  it("削除はインライン確認を経て onRemove が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("keyword.card.remove")));
    expect(screen.getByText(t("keyword.card.confirm"))).toBeTruthy();
    expect(props.onRemove).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText(t("keyword.card.confirmRemove")));
    expect(props.onRemove).toHaveBeenCalledTimes(1);
  });

  it("削除確認は取消で戻せる", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("keyword.card.remove")));
    fireEvent.click(screen.getByText(t("keyword.card.confirmCancel")));
    expect(screen.queryByText(t("keyword.card.confirm"))).toBeNull();
    expect(props.onRemove).not.toHaveBeenCalled();
  });
});
