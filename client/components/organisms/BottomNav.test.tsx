import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import BottomNav from "./BottomNav.tsx";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { t } from "../../locales/i18n.ts";

describe("BottomNav", () => {
  it("番組表・視聴・録画の入口を並べる", async () => {
    renderWithRouter(<BottomNav current="program" />);
    const nav = await screen.findByRole("navigation", { name: t("nav.label") });
    const links = nav.querySelectorAll("a");
    expect(Array.from(links).map((a) => a.textContent)).toEqual([
      t("nav.program"),
      t("nav.watch"),
      t("nav.recordings"),
    ]);
    expect(screen.getByRole("link", { name: t("nav.watch") }).getAttribute("href")).toBe("/watch");
    expect(screen.getByRole("link", { name: t("nav.recordings") }).getAttribute("href")).toBe(
      "/recordings",
    );
  });

  it("current の入口にだけ aria-current=page を付ける", async () => {
    renderWithRouter(<BottomNav current="watch" />);
    expect(
      (await screen.findByRole("link", { name: t("nav.watch") })).getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen.getByRole("link", { name: t("nav.program") }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("settings・null ではどの入口も選択中にしない", async () => {
    renderWithRouter(<BottomNav current="settings" />);
    await screen.findByRole("navigation", { name: t("nav.label") });
    expect(screen.getAllByRole("link").some((a) => a.hasAttribute("aria-current"))).toBe(false);
  });
});
