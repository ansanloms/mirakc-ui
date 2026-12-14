import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import DisplaySection from "./DisplaySection.tsx";
import { t } from "../../../locales/i18n.ts";

function setup(override: Partial<Parameters<typeof DisplaySection>[0]> = {}) {
  const props = {
    colorScheme: "auto" as const,
    onColorSchemeChange: vi.fn(),
    ...override,
  };
  return { ...render(<DisplaySection {...props} />), props };
}

describe("DisplaySection", () => {
  it("見出しとテーマの行を描画する", () => {
    setup();
    expect(screen.getByRole("heading", { name: t("settings.display.title") })).toBeTruthy();
    expect(screen.getAllByText(t("settings.display.theme")).length).toBeGreaterThan(0);
  });

  it("テーマの切替で選択中の値を示す", () => {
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

  it("テーマを選ぶと onColorSchemeChange が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("button", { name: t("settings.display.themeOptions.light") }));
    expect(props.onColorSchemeChange).toHaveBeenCalledWith("light");
  });
});
