import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import LiveCommentSettingsTemplate from "./LiveCommentSettings.tsx";
import type { LiveCommentMapping } from "../../lib/api/live-comment-settings.ts";
import { sampleChannelGroups } from "../../lib/fixtures.ts";
import { t } from "../../locales/i18n.ts";

function mappingOf(overrides: Partial<LiveCommentMapping> = {}): LiveCommentMapping {
  return {
    id: "a",
    channel: "27",
    assignments: [{ source: "nx-jikkyo", channelId: "jk1" }],
    enabled: true,
    createdAt: 0,
    ...overrides,
  };
}

function setup(override: Partial<Parameters<typeof LiveCommentSettingsTemplate>[0]> = {}) {
  const props = {
    status: "ready" as const,
    onRetry: vi.fn(),
    // 選局番号順 (NHK総合 → Eテレ) で並ぶので、index 基準のアサートが崩れないようこの順で渡す。
    mappings: [
      mappingOf({ id: "b", channel: "27", enabled: false }),
      mappingOf({ id: "a", channel: "26" }),
    ],
    channels: sampleChannelGroups,
    regions: [{ id: "kanto", label: "関東" }],
    onApplyDefaults: vi.fn(),
    onAdd: vi.fn(),
    onEdit: vi.fn(),
    onToggle: vi.fn(() => Promise.resolve()),
    onRemove: vi.fn(() => Promise.resolve()),
    onBackToSettings: vi.fn(),
    onOpenWatch: vi.fn(),
    onBack: vi.fn(),
    ...override,
  };
  return { ...render(<LiveCommentSettingsTemplate {...props} />), props };
}

describe("LiveCommentSettings template", () => {
  it("ヘッダに登録数・有効数の集計を出す", () => {
    setup();
    expect(screen.getByText(t("liveComment.head.summary", { total: 2, enabled: 1 }))).toBeTruthy();
  });

  it("各割り当てのカードを描画する (channel 名で解決)", () => {
    setup();
    expect(screen.getByText("NHK総合")).toBeTruthy();
    expect(screen.getByText("Eテレ")).toBeTruthy();
  });

  it("選局番号順で表示する", () => {
    setup({
      mappings: [
        mappingOf({ id: "c", channel: "24" }), // テレビ朝日 (5)
        mappingOf({ id: "a", channel: "26" }), // Eテレ (2)
        mappingOf({ id: "b", channel: "27" }), // NHK総合 (1)
      ],
    });
    const order = ["NHK総合", "Eテレ", "テレビ朝日"].map((name) => screen.getByText(name));
    expect(
      order[0].compareDocumentPosition(order[1]) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      order[1].compareDocumentPosition(order[2]) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("サービスが引けない行は末尾に channel の昇順で置く", () => {
    setup({
      mappings: [
        mappingOf({ id: "x", channel: "99" }),
        mappingOf({ id: "y", channel: "98" }),
        mappingOf({ id: "a", channel: "24" }), // テレビ朝日
      ],
    });
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0].textContent).toContain("テレビ朝日");
    expect(items[1].textContent).toContain("98");
    expect(items[2].textContent).toContain("99");
  });

  it("割り当てが無ければ空状態を出し、ヘッダの追加ボタンで onAdd が発火する", () => {
    const { props } = setup({ mappings: [] });
    expect(screen.getByText(t("liveComment.empty.title"))).toBeTruthy();
    // 空の表示の中には追加ボタンを置かない (ヘッダの 1 つだけ)。
    expect(screen.getAllByText(t("liveComment.add"))).toHaveLength(1);
    fireEvent.click(screen.getByText(t("liveComment.add")));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it("空のときも地域の既定値の登録を出す", () => {
    setup({ mappings: [] });
    expect(screen.getByText(t("liveComment.defaults.button"))).toBeTruthy();
  });

  it("loading は見出しを出して一覧を骨組みにし、追加ボタンと集計は出さない", () => {
    setup({ status: "loading", mappings: undefined, channels: undefined });
    expect(screen.getAllByText(t("liveComment.head.title")).length).toBeGreaterThan(0);
    expect(screen.getByRole("status", { name: t("common.loading") })).toBeTruthy();
    expect(screen.queryByText(t("liveComment.add"))).toBeNull();
    expect(screen.queryByText(t("liveComment.empty.title"))).toBeNull();
  });

  it("error は取得失敗を出し、再試行で onRetry が発火する (空の表示は出さない)", () => {
    const { props } = setup({ status: "error", mappings: undefined, channels: undefined });
    expect(screen.getByRole("alert").textContent).toContain(t("liveComment.loadFailed"));
    expect(screen.queryByText(t("liveComment.empty.title"))).toBeNull();
    expect(screen.queryByText(t("liveComment.add"))).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: t("common.retry") }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("追加ボタンで onAdd が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("liveComment.add")));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it("デフォルト登録 (確認 → 実行) で onApplyDefaults に地域が渡る", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("liveComment.defaults.button")));
    fireEvent.click(screen.getByText(t("liveComment.defaults.apply")));
    expect(props.onApplyDefaults).toHaveBeenCalledWith("kanto");
  });

  it("編集ボタンで onEdit に割り当てが渡る", () => {
    const { props } = setup();
    fireEvent.click(screen.getAllByLabelText(t("liveComment.card.edit"))[0]);
    expect(props.onEdit).toHaveBeenCalledWith(props.mappings[0]);
  });

  it("トグル・削除が割り当て付きで発火し、成功のトーストが出る", async () => {
    const { props } = setup();
    fireEvent.click(screen.getAllByRole("switch")[0]);
    expect(props.onToggle).toHaveBeenCalledWith(props.mappings[0]);
    // 先頭 (b) は停止中だったので「有効にしました」。
    expect(await screen.findByText(t("common.toast.enabled"))).toBeTruthy();

    fireEvent.click(screen.getAllByLabelText(t("liveComment.card.remove"))[0]);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: t("liveComment.card.remove"),
      }),
    );
    expect(props.onRemove).toHaveBeenCalledWith(props.mappings[0]);
    expect(await screen.findByText(t("common.toast.removed"))).toBeTruthy();
  });

  it("ゴミ箱で確認のダイアログが出て、キャンセルでは onRemove を呼ばない", () => {
    const { props } = setup();
    const dialog = screen.getByRole("dialog", { hidden: true }) as HTMLDialogElement;
    expect(dialog.open).toBe(false);

    fireEvent.click(screen.getAllByLabelText(t("liveComment.card.remove"))[0]);
    expect(dialog.open).toBe(true);
    expect(props.onRemove).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: t("common.cancel") }));
    expect(dialog.open).toBe(false);
    expect(props.onRemove).not.toHaveBeenCalled();
  });

  it("確定を押して結果が返るまでは両方のボタンを無効にし、返ったら閉じる", async () => {
    let resolve: () => void = () => {};
    const { props } = setup({
      onRemove: vi.fn(() => new Promise<void>((r) => (resolve = r))),
    });
    fireEvent.click(screen.getAllByLabelText(t("liveComment.card.remove"))[0]);
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    fireEvent.click(within(dialog).getByRole("button", { name: t("liveComment.card.remove") }));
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

  it("有効な割り当てを切り替えると「停止しました」が出る", async () => {
    setup();
    fireEvent.click(screen.getAllByRole("switch")[1]);
    expect(await screen.findByText(t("common.toast.disabled"))).toBeTruthy();
  });

  it("切り替え・削除が失敗すると失敗のトーストが role=alert で出る", async () => {
    setup({
      onToggle: vi.fn(() => Promise.reject(new Error("ng"))),
      onRemove: vi.fn(() => Promise.reject(new Error("ng"))),
    });
    fireEvent.click(screen.getAllByRole("switch")[0]);
    expect((await screen.findByRole("alert")).textContent).toContain(
      t("common.toast.toggleFailed"),
    );

    fireEvent.click(screen.getAllByLabelText(t("liveComment.card.remove"))[0]);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: t("liveComment.card.remove"),
      }),
    );
    expect(await screen.findByText(t("common.toast.removeFailed"))).toBeTruthy();
  });

  it("children (モーダル用スロット) を描画する", () => {
    setup({ children: <div data-testid="modal-slot">modal</div> });
    expect(screen.getByTestId("modal-slot")).toBeTruthy();
  });

  it("番組表へ戻るリンクで onBack が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("liveComment.toolbar.epg")));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("設定へ戻るリンクで onBackToSettings が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("liveComment.toolbar.settings")));
    expect(props.onBackToSettings).toHaveBeenCalledTimes(1);
  });

  it("視聴画面へのリンクで onOpenWatch が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("watch.open")));
    expect(props.onOpenWatch).toHaveBeenCalledTimes(1);
  });
});
