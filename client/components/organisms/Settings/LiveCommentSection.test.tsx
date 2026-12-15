import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import LiveCommentSection from "./LiveCommentSection.tsx";
import type { LiveCommentMapping } from "../../../lib/api/live-comment-settings.ts";
import { sampleChannelGroups } from "../../../lib/fixtures.ts";
import { commentSourceLabel } from "../../../lib/comment-source.ts";
import { t } from "../../../locales/i18n.ts";

function mappingOf(overrides: Partial<LiveCommentMapping> = {}): LiveCommentMapping {
  return {
    id: "a",
    channel: "27",
    source: "nx-jikkyo",
    channelId: "jk1",
    enabled: true,
    createdAt: 0,
    ...overrides,
  };
}

function setup(override: Partial<Parameters<typeof LiveCommentSection>[0]> = {}) {
  const props = {
    // 選局番号順 (NHK総合 → Eテレ) で並ぶので、index 基準のアサートが崩れないようこの順で渡す。
    mappings: [
      mappingOf({ id: "b", channel: "27", enabled: false }),
      mappingOf({ id: "a", channel: "26" }),
    ],
    channels: sampleChannelGroups,
    regions: [{ id: "kanto", label: "関東" }],
    onApplyDefaults: vi.fn(() => Promise.resolve({ added: 3, failed: false })),
    onAdd: vi.fn(),
    onEdit: vi.fn(),
    onToggle: vi.fn(() => Promise.resolve()),
    onRemove: vi.fn(() => Promise.resolve()),
    onToast: vi.fn(),
    ...override,
  };
  return { ...render(<LiveCommentSection {...props} />), props };
}

describe("LiveCommentSection", () => {
  it("節の見出しを出す", () => {
    setup();
    expect(screen.getByRole("heading", { name: t("liveComment.title"), level: 2 })).toBeTruthy();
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

  it("同じ局の行は取得元の順に並べる", () => {
    setup({
      mappings: [
        mappingOf({ id: "b", channel: "27", source: "nx-jikkyo", channelId: "jk1" }),
        mappingOf({ id: "a", channel: "27", source: "nicolive", channelId: "ch1" }),
      ],
    });
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain(commentSourceLabel("nicolive"));
    expect(items[1].textContent).toContain(commentSourceLabel("nx-jikkyo"));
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

  it("割り当てが無ければ空状態を出し、追加ボタンで onAdd が発火する", () => {
    const { props } = setup({ mappings: [] });
    expect(screen.getByText(t("liveComment.empty.title"))).toBeTruthy();
    expect(screen.getByText(t("liveComment.empty.description"))).toBeTruthy();
    // 空の表示の中には追加ボタンを置かない (一覧の下の 1 つだけ)。
    expect(screen.getAllByText(t("liveComment.add"))).toHaveLength(1);
    fireEvent.click(screen.getByText(t("liveComment.add")));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it("空のときも地域の既定値の登録を出す", () => {
    setup({ mappings: [] });
    expect(screen.getByText(t("liveComment.defaults.button"))).toBeTruthy();
  });

  it("地域の選択肢が無ければ既定値の登録を出さない", () => {
    setup({ regions: [] });
    expect(screen.queryByText(t("liveComment.defaults.button"))).toBeNull();
  });

  it("追加ボタンで onAdd が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("liveComment.add")));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  function applyDefaults() {
    fireEvent.click(screen.getByText(t("liveComment.defaults.button")));
    fireEvent.click(screen.getByText(t("liveComment.defaults.apply")));
  }

  it("既定値の追加で onApplyDefaults に地域が渡り、追加できた件数をトーストで出す", async () => {
    const { props } = setup();
    applyDefaults();
    expect(props.onApplyDefaults).toHaveBeenCalledWith("kanto");
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(
        t("liveComment.defaults.toast.added", { count: 3 }),
        "success",
      ),
    );
  });

  it("追加するものが無ければ、その旨をトーストで出す", async () => {
    const { props } = setup({
      onApplyDefaults: vi.fn(() => Promise.resolve({ added: 0, failed: false })),
    });
    applyDefaults();
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("liveComment.defaults.toast.none"), "success"),
    );
  });

  it("既定値の追加が失敗すれば、失敗のトーストを出す", async () => {
    const { props } = setup({ onApplyDefaults: vi.fn(() => Promise.reject(new Error("ng"))) });
    applyDefaults();
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("liveComment.defaults.toast.failed"), "error"),
    );
  });

  it("途中で失敗したら、追加できた件数を添えて失敗のトーストを出す", async () => {
    const { props } = setup({
      onApplyDefaults: vi.fn(() => Promise.resolve({ added: 2, failed: true })),
    });
    applyDefaults();
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(
        t("liveComment.defaults.toast.partial", { count: 2 }),
        "error",
      ),
    );
  });

  it("1 件も追加できずに失敗したら、失敗のトーストを出す", async () => {
    const { props } = setup({
      onApplyDefaults: vi.fn(() => Promise.resolve({ added: 0, failed: true })),
    });
    applyDefaults();
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("liveComment.defaults.toast.failed"), "error"),
    );
  });

  it("チャンネルの一覧が取れていなければ、開くボタンでトーストを出し、枠を開かない", () => {
    const { props } = setup({ defaultsUnavailable: true });
    fireEvent.click(screen.getByText(t("liveComment.defaults.button")));
    expect(screen.queryByLabelText(t("liveComment.defaults.regionLabel"))).toBeNull();
    expect(props.onApplyDefaults).not.toHaveBeenCalled();
    expect(props.onToast).toHaveBeenCalledWith(
      t("liveComment.defaults.toast.unavailable"),
      "error",
    );
  });

  it("既定値の追加中は開くボタンを押せない", () => {
    setup({ applyingDefaults: true });
    const button = screen.getByText(t("liveComment.defaults.button")).closest("button")!;
    expect(button.disabled).toBe(true);
  });

  it("編集ボタンで onEdit に割り当てが渡る", () => {
    const { props } = setup();
    fireEvent.click(screen.getAllByLabelText(t("liveComment.card.edit"))[0]);
    expect(props.onEdit).toHaveBeenCalledWith(props.mappings[0]);
  });

  it("トグル・削除が割り当て付きで発火し、成功の onToast が呼ばれる", async () => {
    const { props } = setup();
    fireEvent.click(screen.getAllByRole("switch")[0]);
    expect(props.onToggle).toHaveBeenCalledWith(props.mappings[0]);
    // 先頭 (b) は停止中だったので「有効にしました」。
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.enabled"), "success"),
    );

    fireEvent.click(screen.getAllByLabelText(t("liveComment.card.remove"))[0]);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: t("liveComment.card.remove"),
      }),
    );
    expect(props.onRemove).toHaveBeenCalledWith(props.mappings[0]);
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.removed"), "success"),
    );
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
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.removed"), "success"),
    );
    await waitFor(() => expect(dialog.open).toBe(false));
  });

  it("有効な割り当てを切り替えると「停止しました」の onToast が呼ばれる", async () => {
    const { props } = setup();
    fireEvent.click(screen.getAllByRole("switch")[1]);
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.disabled"), "success"),
    );
  });

  it("切り替え・削除が失敗すると失敗の onToast が呼ばれる", async () => {
    const { props } = setup({
      onToggle: vi.fn(() => Promise.reject(new Error("ng"))),
      onRemove: vi.fn(() => Promise.reject(new Error("ng"))),
    });
    fireEvent.click(screen.getAllByRole("switch")[0]);
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.toggleFailed"), "error"),
    );

    fireEvent.click(screen.getAllByLabelText(t("liveComment.card.remove"))[0]);
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: t("liveComment.card.remove"),
      }),
    );
    await waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.removeFailed"), "error"),
    );
  });
});
