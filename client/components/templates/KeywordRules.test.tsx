import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import KeywordRulesTemplate from "./KeywordRules.tsx";
import type { KeywordRule } from "../../lib/api/keyword-rules.ts";
import { buildSamplePrograms, sampleChannelGroups, sampleServices } from "../../lib/fixtures.ts";
import { useShowToast } from "../../hooks/use-toast.ts";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { t } from "../../locales/i18n.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const programs = buildSamplePrograms(now + 60 * 60 * 1000);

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

async function setup(override: Partial<Parameters<typeof KeywordRulesTemplate>[0]> = {}) {
  const props = {
    status: "ready" as const,
    onRetry: vi.fn(),
    rules: [ruleOf(), ruleOf({ id: "b", keyword: "映画", enabled: false })],
    services: sampleServices,
    channels: sampleChannelGroups,
    programs,
    currentEpochMs: now,
    onAdd: vi.fn(),
    onEdit: vi.fn(),
    onToggle: vi.fn(() => Promise.resolve()),
    onRemove: vi.fn(() => Promise.resolve()),
    ...override,
  };
  const view = renderWithRouter(<KeywordRulesTemplate {...props} />);
  await screen.findByRole("navigation", { name: t("recordings.tabsLabel") });
  return { ...view, props };
}

describe("KeywordRules template", () => {
  it("ヘッダに予約とキーワード録画のタブを出し、キーワード録画が選択中になる", async () => {
    await setup();
    expect(
      screen
        .getByRole("link", { name: t("recordings.tabs.keywords") })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.queryByRole("link", { name: t("settings.title") })).toBeNull();
  });

  it("各ルールのカードを描画する", async () => {
    await setup();
    expect(screen.getByText("ニュース")).toBeTruthy();
    expect(screen.getByText("映画")).toBeTruthy();
    expect(
      screen.getByText(
        `${t("keyword.card.allChannels")}・${t("keyword.card.matches", { count: 2 })}`,
      ),
    ).toBeTruthy();
  });

  it("ルールが無ければ空状態を出し、ヘッダの登録ボタンで onAdd が発火する", async () => {
    const { props } = await setup({ rules: [] });
    expect(screen.getByText(t("keyword.empty.title"))).toBeTruthy();
    // 空の表示の中には追加ボタンを置かない (ヘッダの 1 つだけ)。
    expect(screen.getAllByText(t("keyword.add"))).toHaveLength(1);

    fireEvent.click(screen.getByText(t("keyword.add")));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it("loading はタブと追加ボタンを出して一覧を骨組みにする", async () => {
    await setup({ status: "loading", rules: undefined });
    expect(screen.getByText(t("keyword.add"))).toBeTruthy();
    expect(screen.getByRole("status", { name: t("common.loading") })).toBeTruthy();
    expect(screen.queryByText(t("keyword.empty.title"))).toBeNull();
  });

  it("error は取得失敗を出し、再試行で onRetry が発火する (空の表示は出さない)", async () => {
    const { props } = await setup({ status: "error", rules: undefined });
    expect(screen.getByRole("alert").textContent).toContain(t("keyword.loadFailed"));
    expect(screen.queryByText(t("keyword.empty.title"))).toBeNull();
    expect(screen.queryByText(t("keyword.add"))).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: t("common.retry") }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("登録ボタンで onAdd が発火する (新規モーダルは子ルートが描画)", async () => {
    const { props } = await setup();
    fireEvent.click(screen.getByText(t("keyword.add")));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it("編集ボタンで onEdit にルールが渡る", async () => {
    const { props } = await setup();
    fireEvent.click(screen.getAllByLabelText(t("keyword.card.edit"))[0]);
    expect(props.onEdit).toHaveBeenCalledWith(props.rules[0]);
  });

  it("トグル・削除がルール付きで発火し、成功のトーストが出る", async () => {
    const { props } = await setup();
    fireEvent.click(screen.getAllByRole("switch")[0]);
    expect(props.onToggle).toHaveBeenCalledWith(props.rules[0]);
    // 有効だったルールを切り替えたので「停止しました」。
    expect(await screen.findByText(t("common.toast.disabled"))).toBeTruthy();

    fireEvent.click(screen.getAllByLabelText(t("keyword.card.remove"))[0]);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: t("keyword.card.remove") }),
    );
    expect(props.onRemove).toHaveBeenCalledWith(props.rules[0]);
    expect(await screen.findByText(t("common.toast.removed"))).toBeTruthy();
  });

  it("ゴミ箱で確認のダイアログが出て、キャンセルでは onRemove を呼ばない", async () => {
    const { props } = await setup();
    const dialog = screen.getByRole("dialog", { hidden: true }) as HTMLDialogElement;
    expect(dialog.open).toBe(false);

    fireEvent.click(screen.getAllByLabelText(t("keyword.card.remove"))[0]);
    expect(dialog.open).toBe(true);
    expect(props.onRemove).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: t("common.cancel") }));
    expect(dialog.open).toBe(false);
    expect(props.onRemove).not.toHaveBeenCalled();
  });

  it("確定を押して結果が返るまでは両方のボタンを無効にし、返ったら閉じる", async () => {
    let resolve: () => void = () => {};
    const { props } = await setup({
      onRemove: vi.fn(() => new Promise<void>((r) => (resolve = r))),
    });
    fireEvent.click(screen.getAllByLabelText(t("keyword.card.remove"))[0]);
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    fireEvent.click(within(dialog).getByRole("button", { name: t("keyword.card.remove") }));
    expect(props.onRemove).toHaveBeenCalledTimes(1);
    for (const button of within(dialog).getAllByRole("button", { name: /./ })) {
      if (button.closest("footer")) {
        expect((button as HTMLButtonElement).disabled).toBe(true);
      }
    }
    expect(dialog.open).toBe(true);

    resolve();
    await screen.findByText(t("common.toast.removed"));
    await waitFor(() => expect(dialog.open).toBe(false));
  });

  it("停止中のルールを切り替えると「有効にしました」が出る", async () => {
    await setup();
    fireEvent.click(screen.getAllByRole("switch")[1]);
    expect(await screen.findByText(t("common.toast.enabled"))).toBeTruthy();
  });

  it("切り替え・削除が失敗すると失敗のトーストが role=alert で出る", async () => {
    await setup({
      onToggle: vi.fn(() => Promise.reject(new Error("ng"))),
      onRemove: vi.fn(() => Promise.reject(new Error("ng"))),
    });
    fireEvent.click(screen.getAllByRole("switch")[0]);
    expect((await screen.findByRole("alert")).textContent).toContain(
      t("common.toast.toggleFailed"),
    );

    fireEvent.click(screen.getAllByLabelText(t("keyword.card.remove"))[0]);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: t("keyword.card.remove") }),
    );
    expect(await screen.findByText(t("common.toast.removeFailed"))).toBeTruthy();
  });

  it("children (モーダル用スロット) を描画する", async () => {
    await setup({ children: <div data-testid="modal-slot">modal</div> });
    expect(screen.getByTestId("modal-slot")).toBeTruthy();
  });

  it("children (子ルート) が useShowToast で出したトーストを、ページのトーストに出す", async () => {
    function Child() {
      const show = useShowToast();
      return <button onClick={() => show(t("common.toast.added"), "success")}>child</button>;
    }
    await setup({ children: <Child /> });
    fireEvent.click(screen.getByText("child"));
    expect(await screen.findByText(t("common.toast.added"))).toBeTruthy();
  });
});
