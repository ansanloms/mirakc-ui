import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import MappingFormModal from "./MappingFormModal.tsx";
import type { LiveCommentMapping } from "../../../lib/api/live-comment-settings.ts";
import { sampleChannelGroups } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";

function setup(override: Partial<Parameters<typeof MappingFormModal>[0]> = {}) {
  const props = {
    open: true,
    channels: sampleChannelGroups,
    onSave: vi.fn(),
    onClose: vi.fn(),
    ...override,
  };
  return { ...render(<MappingFormModal {...props} />), props };
}

function saveButton() {
  return screen.getByText(t("liveComment.modal.save")).closest("button")!;
}

function idInputs() {
  return screen.queryAllByLabelText<HTMLInputElement>(t("liveComment.modal.idLabel"));
}

function addAssignment() {
  fireEvent.click(screen.getByText(t("liveComment.modal.addAssignment")));
}

function pickChannel(id: string) {
  fireEvent.change(screen.getByLabelText(t("liveComment.modal.channel")), {
    target: { value: id },
  });
}

function submit(container: HTMLElement) {
  fireEvent.submit(container.querySelector("form")!);
}

describe("MappingFormModal", () => {
  it("error を渡すと alert で出し、渡さなければ出さない", () => {
    const { unmount } = setup();
    expect(screen.queryByRole("alert")).toBeNull();
    unmount();
    setup({ error: "保存できませんでした" });
    expect(screen.getByRole("alert").textContent).toBe("保存できませんでした");
  });

  it("新規: チャンネル未選択では保存できない", () => {
    setup();
    expect(screen.getByText(t("liveComment.modal.titleNew"))).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
  });

  it("割り当てが 0 件でも保存でき、空 ID の行は送信前に捨てる", async () => {
    const { props, container } = setup();
    expect(saveButton().disabled).toBe(true);
    pickChannel("27");
    expect(saveButton().disabled).toBe(false);
    // 行を足しただけ (ID 未入力) でも保存できる。
    addAssignment();
    expect(saveButton().disabled).toBe(false);
    submit(container);
    await waitFor(() =>
      expect(props.onSave).toHaveBeenCalledWith({
        channel: "27",
        assignments: [],
        enabled: true,
      }),
    );
  });

  it("取得元が違えば同じ ID 文字列でも重複扱いしない", () => {
    setup();
    pickChannel("27");
    addAssignment();
    addAssignment();
    fireEvent.change(screen.getAllByLabelText(t("liveComment.modal.sourceLabel"))[1], {
      target: { value: "nx-jikkyo" },
    });
    // ch1 は nicolive では有効、nx-jikkyo では形式不正。ID 文字列は同じ。
    fireEvent.change(idInputs()[0], { target: { value: "ch1" } });
    fireEvent.change(idInputs()[1], { target: { value: "ch1" } });
    expect(screen.queryByText(/重複/)).toBeNull();
    expect(screen.getByText(t("liveComment.modal.error.format", { count: 1 }))).toBeTruthy();
    const bad = idInputs().map((input) => input.getAttribute("aria-invalid") === "true");
    expect(bad).toEqual([false, true]);
    expect(saveButton().disabled).toBe(true);
  });

  it("同じ取得元と ID の重複行をハイライトし、保存できない", () => {
    setup();
    pickChannel("27");
    addAssignment();
    addAssignment();
    addAssignment();
    fireEvent.change(idInputs()[0], { target: { value: "ch1" } });
    // 空行を挟んでも、元の行番号で重複行を指す。
    fireEvent.change(idInputs()[2], { target: { value: " ch1 " } });
    expect(saveButton().disabled).toBe(true);
    expect(screen.getByText(t("liveComment.modal.error.duplicate", { ids: "ch1" }))).toBeTruthy();
    const bad = idInputs().map((input) => input.getAttribute("aria-invalid") === "true");
    expect(bad).toEqual([true, false, true]);
  });

  it("形式不正の行を元の行番号でハイライトする", () => {
    setup();
    pickChannel("27");
    addAssignment();
    addAssignment();
    addAssignment();
    fireEvent.change(idInputs()[1], { target: { value: "ch1" } });
    fireEvent.change(idInputs()[2], { target: { value: "jk9" } });
    expect(screen.getByText(t("liveComment.modal.error.format", { count: 1 }))).toBeTruthy();
    const bad = idInputs().map((input) => input.getAttribute("aria-invalid") === "true");
    expect(bad).toEqual([false, false, true]);
  });

  it("チャンネルは放送波ごとに束ね、局番号と局名を項目にする", () => {
    setup();
    const select = screen.getByLabelText<HTMLSelectElement>(t("liveComment.modal.channel"));
    expect(Array.from(select.querySelectorAll("optgroup")).map((g) => g.label)).toEqual([
      "地上波",
      "BS",
    ]);
    const nhk = Array.from(select.options).find((o) => o.value === "27")!;
    expect(nhk.textContent).toMatch(/^\d+ NHK総合$/);
  });

  it("保存中は保存を押せず、送信しても onSave を呼ばない", () => {
    const { props, container } = setup({ busy: true });
    pickChannel("27");
    expect(saveButton().disabled).toBe(true);
    submit(container);
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("割り当てを手動で追加して送信する", async () => {
    const { props, container } = setup();
    pickChannel("27");
    addAssignment();
    // 追加行の取得元は既定で nicolive。ID を手入力する。
    fireEvent.change(idInputs()[0], { target: { value: " ch2646436 " } });
    submit(container);
    await waitFor(() =>
      expect(props.onSave).toHaveBeenCalledWith({
        channel: "27",
        assignments: [{ source: "nicolive", channelId: "ch2646436" }],
        enabled: true,
      }),
    );
  });

  it("ID 形式が不正だと保存できない", () => {
    setup();
    pickChannel("27");
    addAssignment();
    // nicolive 行に jk 形式を入れる
    fireEvent.change(idInputs()[0], { target: { value: "jk999" } });
    expect(saveButton().disabled).toBe(true);
  });

  it("割り当てを追加・削除できる", () => {
    setup();
    pickChannel("27");
    expect(idInputs()).toHaveLength(0);
    addAssignment();
    expect(idInputs()).toHaveLength(1);
    addAssignment();
    expect(idInputs()).toHaveLength(2);
    fireEvent.click(screen.getAllByLabelText(t("liveComment.modal.removeAssignment"))[1]);
    expect(idInputs()).toHaveLength(1);
  });

  it("編集: 既存値をプリフィルし enabled を維持する", async () => {
    const initial: LiveCommentMapping = {
      id: "a",
      channel: "27",
      assignments: [{ source: "nx-jikkyo", channelId: "jk1" }],
      enabled: false,
      createdAt: 0,
    };
    const { props, container } = setup({ initial });
    expect(screen.getByText(t("liveComment.modal.titleEdit"))).toBeTruthy();
    expect(idInputs()[0].value).toBe("jk1");
    expect(saveButton()).toBeTruthy();

    submit(container);
    await waitFor(() =>
      expect(props.onSave).toHaveBeenCalledWith({
        channel: "27",
        assignments: [{ source: "nx-jikkyo", channelId: "jk1" }],
        enabled: false,
      }),
    );
  });

  it("キャンセルで onClose が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("liveComment.modal.cancel")));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("閉じる動きが終わったことを onClosed へ通す", () => {
    vi.useFakeTimers();
    try {
      const onClosed = vi.fn();
      const { rerender, props } = setup({ onClosed });
      rerender(<MappingFormModal {...props} open={false} />);
      act(() => vi.advanceTimersByTime(1000));
      expect(onClosed).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
