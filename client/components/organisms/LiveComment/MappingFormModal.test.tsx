import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

function idInput() {
  return screen.getByLabelText<HTMLInputElement>(t("liveComment.modal.idLabel"));
}

function pickSource(source: string) {
  fireEvent.change(screen.getByLabelText(t("liveComment.modal.sourceLabel")), {
    target: { value: source },
  });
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
  it("開くとチャンネル選択にフォーカスが当たる", () => {
    setup();
    expect(document.activeElement).toBe(screen.getByLabelText(t("liveComment.modal.channel")));
  });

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

  it("ID が空のあいだは保存できず、エラーも出さない", () => {
    const { props, container } = setup();
    pickChannel("27");
    expect(idInput().value).toBe("");
    expect(saveButton().disabled).toBe(true);
    expect(screen.queryByText(t("liveComment.modal.error.format"))).toBeNull();
    submit(container);
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("取得元に合わない ID は形式エラーにして保存できない", () => {
    setup();
    pickChannel("27");
    // 既定の取得元 (nicolive) に jk 形式を入れる。
    fireEvent.change(idInput(), { target: { value: "jk999" } });
    expect(screen.getByText(t("liveComment.modal.error.format"))).toBeTruthy();
    expect(idInput().getAttribute("aria-invalid")).toBe("true");
    expect(saveButton().disabled).toBe(true);
    // 取得元を合わせると解消する。
    pickSource("nx-jikkyo");
    expect(screen.queryByText(t("liveComment.modal.error.format"))).toBeNull();
    expect(saveButton().disabled).toBe(false);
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

  it("取得元と ID を入力して送信する", async () => {
    const { props, container } = setup();
    pickChannel("27");
    fireEvent.change(idInput(), { target: { value: " ch2646436 " } });
    expect(saveButton().disabled).toBe(false);
    submit(container);
    await waitFor(() =>
      expect(props.onSave).toHaveBeenCalledWith({
        channel: "27",
        source: "nicolive",
        channelId: "ch2646436",
        enabled: true,
      }),
    );
  });

  it("編集: 既存値をプリフィルし enabled を維持する", async () => {
    const initial: LiveCommentMapping = {
      id: "a",
      channel: "27",
      source: "nx-jikkyo",
      channelId: "jk1",
      enabled: false,
      createdAt: 0,
    };
    const { props, container } = setup({ initial });
    expect(screen.getByText(t("liveComment.modal.titleEdit"))).toBeTruthy();
    expect(idInput().value).toBe("jk1");
    expect(saveButton()).toBeTruthy();

    submit(container);
    await waitFor(() =>
      expect(props.onSave).toHaveBeenCalledWith({
        channel: "27",
        source: "nx-jikkyo",
        channelId: "jk1",
        enabled: false,
      }),
    );
  });

  it("キャンセルで onClose が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("liveComment.modal.cancel")));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
