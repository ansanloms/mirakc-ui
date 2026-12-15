import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import RuleFormModal from "./RuleFormModal.tsx";
import type { KeywordRule } from "../../../lib/api/keyword-rules.ts";
import { buildUpcoming } from "../../../lib/keyword-preview.ts";
import { localEndOfDay, localStartOfDay } from "../../../lib/datetime.ts";
import { buildSamplePrograms, sampleChannelGroups, sampleServices } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
// fixtures は base-30分 起点で番組を組む。全番組が未来になるよう base を未来へ。
const programs = buildSamplePrograms(now + 60 * 60 * 1000);
const upcoming = buildUpcoming(programs, sampleServices, now);

function setup(override: Partial<Parameters<typeof RuleFormModal>[0]> = {}) {
  const props = {
    open: true,
    channels: sampleChannelGroups,
    upcoming,
    onSave: vi.fn(),
    onClose: vi.fn(),
    ...override,
  };
  return { ...render(<RuleFormModal {...props} />), props };
}

function keywordInput() {
  return screen.getByPlaceholderText<HTMLInputElement>(t("keyword.modal.keywordPlaceholder"));
}

function saveButton() {
  return screen.getByText(t("keyword.modal.save")).closest("button")!;
}

function submit(container: HTMLElement) {
  fireEvent.submit(container.querySelector("form")!);
}

describe("RuleFormModal", () => {
  it("新規: キーワードが空なら保存できずプレビューは案内文", () => {
    setup();
    expect(screen.getByText(t("keyword.modal.titleNew"))).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
    expect(screen.getByText(t("keyword.modal.preview.noKeyword"))).toBeTruthy();
  });

  it("新規: defaultKeyword を欄に入れ、プレビューを出し、保存できる", () => {
    setup({ defaultKeyword: "ニュース" });
    expect(keywordInput().value).toBe("ニュース");
    expect(screen.getByText(t("keyword.modal.preview.count", { count: 2 }))).toBeTruthy();
    expect(saveButton().disabled).toBe(false);
  });

  it("編集: initial があれば defaultKeyword は使わない", () => {
    const initial: KeywordRule = {
      id: "a",
      keyword: "ドラマ",
      channels: [],
      genres: [],
      enabled: true,
      createdAt: 0,
    };
    setup({ initial, defaultKeyword: "ニュース" });
    expect(keywordInput().value).toBe("ドラマ");
  });

  it("キーワード入力で一致プレビューが出る", () => {
    setup();
    fireEvent.change(keywordInput(), { target: { value: "ニュース" } });

    // ニュース７ (GR) と BSニュース (BS) が一致する。
    expect(screen.getByText("ニュース７")).toBeTruthy();
    expect(screen.getByText("BSニュース")).toBeTruthy();
    expect(screen.getByText(t("keyword.modal.preview.count", { count: 2 }))).toBeTruthy();
    expect(saveButton().disabled).toBe(false);
  });

  it("一致しないキーワードは noMatch を出す", () => {
    setup();
    fireEvent.change(keywordInput(), { target: { value: "存在しない番組" } });
    expect(screen.getByText(t("keyword.modal.preview.noMatch"))).toBeTruthy();
  });

  it("チャンネル選択でプレビューが絞られる", () => {
    setup();
    fireEvent.change(keywordInput(), { target: { value: "ニュース" } });
    // BS NHK のみ選択。
    fireEvent.click(screen.getByText("BS NHK"));

    expect(screen.queryByText("ニュース７")).toBeNull();
    expect(screen.getByText("BSニュース")).toBeTruthy();
  });

  it("ジャンル選択でプレビューが絞られる", () => {
    setup();
    fireEvent.change(keywordInput(), { target: { value: "中継" } });
    // サッカー中継 (lv1=1 スポーツ)。報道 (lv1=0) を選ぶと外れる。
    expect(screen.getByText("サッカー中継")).toBeTruthy();
    fireEvent.click(screen.getByText(t("genre.news")));
    expect(screen.queryByText("サッカー中継")).toBeNull();
  });

  it("期間が開始 > 終了ならエラーを出し保存できない", () => {
    setup();
    fireEvent.change(keywordInput(), { target: { value: "ニュース" } });
    fireEvent.change(screen.getByLabelText(t("keyword.modal.from")), {
      target: { value: "2026-06-20" },
    });
    fireEvent.change(screen.getByLabelText(t("keyword.modal.to")), {
      target: { value: "2026-06-10" },
    });

    expect(screen.getByText(t("keyword.modal.periodError"))).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
  });

  it("期間が不正のとき、終了日の入力の説明がエラー文になる", () => {
    setup();
    fireEvent.change(screen.getByLabelText(t("keyword.modal.from")), {
      target: { value: "2026-06-20" },
    });
    fireEvent.change(screen.getByLabelText(t("keyword.modal.to")), {
      target: { value: "2026-06-10" },
    });
    const describedBy = screen
      .getByLabelText(t("keyword.modal.to"))
      .getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy ?? "")?.textContent).toBe(
      t("keyword.modal.periodError"),
    );
  });

  it("送信で正規化済みの入力を onSave に渡す", async () => {
    const { props, container } = setup();
    fireEvent.change(keywordInput(), { target: { value: "  ニュース  " } });
    fireEvent.click(screen.getByText("NHK総合"));
    fireEvent.click(screen.getByText(t("genre.news")));
    submit(container);

    // form.handleSubmit は非同期のため onSave 呼び出しを待つ。
    await waitFor(() =>
      expect(props.onSave).toHaveBeenCalledWith({
        keyword: "ニュース",
        from: undefined,
        to: undefined,
        channels: ["27"],
        genres: [0],
        enabled: true,
      }),
    );
  });

  it("編集: 既存値をプリフィルし enabled を維持する", async () => {
    const initial: KeywordRule = {
      id: "a",
      keyword: "ドラマ",
      from: localStartOfDay("2026-06-01"),
      to: localEndOfDay("2026-06-30"),
      channels: ["27"],
      genres: [3],
      enabled: false,
      createdAt: 0,
    };
    const { props, container } = setup({ initial });

    expect(screen.getByText(t("keyword.modal.titleEdit"))).toBeTruthy();
    expect(keywordInput().value).toBe("ドラマ");
    expect(saveButton()).toBeTruthy();

    submit(container);
    // form.handleSubmit は非同期のため onSave 呼び出しを待つ。
    await waitFor(() =>
      expect(props.onSave).toHaveBeenCalledWith({
        keyword: "ドラマ",
        from: localStartOfDay("2026-06-01"),
        to: localEndOfDay("2026-06-30"),
        channels: ["27"],
        genres: [3],
        enabled: false,
      }),
    );
  });

  it("error を渡すとフッタの上に alert で出し、渡さなければ出さない", () => {
    const { rerender, props } = setup({ defaultKeyword: "ニュース" });
    expect(screen.queryByRole("alert")).toBeNull();

    rerender(<RuleFormModal {...props} defaultKeyword="ニュース" error="保存できませんでした" />);
    expect(screen.getByRole("alert").textContent).toBe("保存できませんでした");
    // 失敗しても入力は残る。
    expect(keywordInput().value).toBe("ニュース");
  });

  it("保存中は保存を押せず、送信しても onSave を呼ばない", async () => {
    const { props, container } = setup({ defaultKeyword: "ニュース", busy: true });
    expect(saveButton().disabled).toBe(true);
    submit(container);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("チャンネルを選ぶと選択解除が出て、押すと外れる", () => {
    setup({ defaultKeyword: "ニュース" });
    const clearChannels = {
      name: t("keyword.modal.clearSelectionOf", { label: t("keyword.modal.channels") }),
    };
    expect(screen.queryByRole("button", clearChannels)).toBeNull();
    fireEvent.click(screen.getByText("BS NHK"));
    fireEvent.click(screen.getByRole("button", clearChannels));
    expect(screen.getByText("ニュース７")).toBeTruthy();
  });

  it("チャンネルとジャンルの選択解除は欄ごとの名前で引け、押した欄だけが外れる", () => {
    setup({ defaultKeyword: "ニュース" });
    const clearChannels = {
      name: t("keyword.modal.clearSelectionOf", { label: t("keyword.modal.channels") }),
    };
    const clearGenres = {
      name: t("keyword.modal.clearSelectionOf", { label: t("keyword.modal.genres") }),
    };
    const channelChip = screen.getByText("BS NHK").closest("button")!;
    const genreChip = screen.getByText(t("genre.news")).closest("button")!;
    fireEvent.click(channelChip);
    fireEvent.click(genreChip);
    expect(screen.getAllByRole("button", clearChannels)).toHaveLength(1);
    expect(screen.getAllByRole("button", clearGenres)).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", clearGenres));
    expect(genreChip.getAttribute("aria-pressed")).toBe("false");
    expect(channelChip.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByRole("button", clearGenres)).toBeNull();

    fireEvent.click(genreChip);
    fireEvent.click(screen.getByRole("button", clearChannels));
    expect(channelChip.getAttribute("aria-pressed")).toBe("false");
    expect(genreChip.getAttribute("aria-pressed")).toBe("true");
  });

  it("期間を入れるとクリアが出て、押すと両方の日付が空になる", () => {
    setup();
    fireEvent.change(screen.getByLabelText(t("keyword.modal.from")), {
      target: { value: "2026-06-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: t("keyword.modal.clear") }));
    expect((screen.getByLabelText(t("keyword.modal.from")) as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(t("keyword.modal.to")) as HTMLInputElement).value).toBe("");
  });

  it("閉じる動きが終わったことを onClosed へ通す", () => {
    vi.useFakeTimers();
    try {
      const onClosed = vi.fn();
      const { rerender, props } = setup({ onClosed });
      rerender(<RuleFormModal {...props} open={false} />);
      act(() => vi.advanceTimersByTime(1000));
      expect(onClosed).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
