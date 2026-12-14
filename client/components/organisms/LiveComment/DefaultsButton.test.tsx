import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import DefaultsButton from "./DefaultsButton.tsx";
import { t } from "../../../locales/i18n.ts";

const regions = [
  { id: "kanto", label: "関東" },
  { id: "kansai", label: "関西" },
];

function setup(override: Partial<Parameters<typeof DefaultsButton>[0]> = {}) {
  const props = {
    regions,
    onApply: vi.fn(),
    ...override,
  };
  return { ...render(<DefaultsButton {...props} />), props };
}

describe("DefaultsButton", () => {
  it("地域が空なら何も描画しない", () => {
    const { container } = setup({ regions: [] });
    expect(container.firstChild).toBeNull();
  });

  it("閉じている間は開くボタンだけを出す", () => {
    setup();
    expect(screen.getByText(t("liveComment.defaults.button"))).toBeTruthy();
    expect(screen.queryByLabelText(t("liveComment.defaults.regionLabel"))).toBeNull();
  });

  it("開くと地域の選択と「追加」「キャンセル」を出し、追加で選択中の地域を onApply に渡す", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("liveComment.defaults.button")));
    expect(screen.getByLabelText(t("liveComment.defaults.regionLabel"))).toBeTruthy();
    expect(props.onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText(t("liveComment.defaults.apply")));
    expect(props.onApply).toHaveBeenCalledWith("kanto");
    // 渡したら閉じる。
    expect(screen.queryByLabelText(t("liveComment.defaults.regionLabel"))).toBeNull();
  });

  it("地域を変えると onApply にその地域が渡る", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("liveComment.defaults.button")));
    fireEvent.change(screen.getByLabelText(t("liveComment.defaults.regionLabel")), {
      target: { value: "kansai" },
    });
    fireEvent.click(screen.getByText(t("liveComment.defaults.apply")));
    expect(props.onApply).toHaveBeenCalledWith("kansai");
  });

  it("キャンセルで閉じ、onApply は呼ばない", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("liveComment.defaults.button")));
    fireEvent.click(screen.getByText(t("liveComment.defaults.cancel")));
    expect(screen.queryByLabelText(t("liveComment.defaults.regionLabel"))).toBeNull();
    expect(props.onApply).not.toHaveBeenCalled();
  });

  it("onBeforeOpen が false を返すと開かない", () => {
    const onBeforeOpen = vi.fn(() => false);
    setup({ onBeforeOpen });
    fireEvent.click(screen.getByText(t("liveComment.defaults.button")));
    expect(onBeforeOpen).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText(t("liveComment.defaults.regionLabel"))).toBeNull();
  });

  it("開くと説明の 1 行を出す", () => {
    setup();
    fireEvent.click(screen.getByText(t("liveComment.defaults.button")));
    expect(screen.getByText(t("liveComment.defaults.confirm"))).toBeTruthy();
  });

  it("適用中は開くボタンを押せない", () => {
    setup({ busy: true });
    const button = screen.getByText(t("liveComment.defaults.button")).closest("button")!;
    expect(button.disabled).toBe(true);
  });
});
