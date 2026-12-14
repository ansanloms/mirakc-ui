import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import Settings from "./Settings.tsx";
import { t } from "../../locales/i18n.ts";

function setup(override: Partial<Parameters<typeof Settings>[0]> = {}) {
  const props = {
    onOpenKeywords: vi.fn(),
    onOpenNotification: vi.fn(),
    onOpenLiveComments: vi.fn(),
    colorScheme: "auto" as const,
    onColorSchemeChange: vi.fn(),
    ...override,
  };
  return { ...render(<Settings {...props} />), props };
}

describe("Settings template", () => {
  it("タイトル・リード文・キーワード自動録画のカードを描画する", () => {
    setup();
    expect(screen.getAllByText(t("settings.title")).length).toBeGreaterThan(0);
    expect(screen.getByText(t("settings.lead"))).toBeTruthy();
    expect(screen.getByText(t("keyword.title"))).toBeTruthy();
    expect(screen.getByText(t("settings.cards.keyword.description"))).toBeTruthy();
  });

  it("キーワード自動録画のカードで onOpenKeywords が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("keyword.title")));
    expect(props.onOpenKeywords).toHaveBeenCalledTimes(1);
  });

  it("通知設定のカードで onOpenNotification が発火する", () => {
    const { props } = setup();
    expect(screen.getByText(t("settings.cards.notification.description"))).toBeTruthy();
    fireEvent.click(screen.getByText(t("notification.title")));
    expect(props.onOpenNotification).toHaveBeenCalledTimes(1);
  });

  it("実況連携のカードで onOpenLiveComments が発火する", () => {
    const { props } = setup();
    expect(screen.getByText(t("settings.cards.liveComment.description"))).toBeTruthy();
    fireEvent.click(screen.getByText(t("liveComment.title")));
    expect(props.onOpenLiveComments).toHaveBeenCalledTimes(1);
  });

  it("配色の切替で選択中の値を示す", () => {
    setup({ colorScheme: "dark" });
    const group = screen.getByRole("group", { name: t("settings.display.theme") });
    expect(
      within(group)
        .getByRole("button", { name: t("settings.display.themeOptions.dark") })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      within(group)
        .getByRole("button", { name: t("settings.display.themeOptions.auto") })
        .getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("配色を選ぶと onColorSchemeChange が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("button", { name: t("settings.display.themeOptions.light") }));
    expect(props.onColorSchemeChange).toHaveBeenCalledWith("light");
  });
});
