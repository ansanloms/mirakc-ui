import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import AppShell from "./AppShell.tsx";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { t } from "../../locales/i18n.ts";

describe("AppShell", () => {
  it("ヘッダ・中身・下のナビを描画する", async () => {
    const { container } = renderWithRouter(
      <AppShell current="watch" title="視聴">
        <p>中身</p>
      </AppShell>,
    );
    expect(await screen.findByText("中身")).toBeTruthy();
    expect(container.querySelector("header")).not.toBeNull();
    // ヘッダと下のナビ、それぞれに同じ名前の nav がある。
    expect(screen.getAllByRole("navigation", { name: t("nav.label") })).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("視聴");
  });

  it("current をヘッダと下のナビの両方に渡す", async () => {
    renderWithRouter(
      <AppShell current="program" title="番組表">
        <p>中身</p>
      </AppShell>,
    );
    const navs = await screen.findAllByRole("navigation", { name: t("nav.label") });
    for (const nav of navs) {
      expect(
        within(nav)
          .getByRole("link", { name: t("nav.program") })
          .getAttribute("aria-current"),
      ).toBe("page");
    }
  });

  it("search をヘッダへ渡す", async () => {
    renderWithRouter(
      <AppShell
        current="program"
        title="番組表"
        search={{ query: undefined, onQueryChange: vi.fn() }}
      >
        <p>中身</p>
      </AppShell>,
    );
    expect(
      (await screen.findByRole("link", { name: t("search.label") })).getAttribute("href"),
    ).toBe("/search");
  });
});
