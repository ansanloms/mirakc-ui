import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import RecordingsHead from "./Head.tsx";
import { renderWithRouter } from "../../../lib/test-router.tsx";
import { t } from "../../../locales/i18n.ts";

describe("RecordingsHead", () => {
  it("予約とキーワード録画のタブを並べ、current にだけ aria-current を付ける", async () => {
    renderWithRouter(<RecordingsHead current="keywords" />);
    const nav = await screen.findByRole("navigation", { name: t("recordings.tabsLabel") });
    const schedules = within(nav).getByRole("link", { name: t("recordings.tabs.schedules") });
    const keywords = within(nav).getByRole("link", { name: t("recordings.tabs.keywords") });
    expect(schedules.getAttribute("href")).toBe("/recordings");
    expect(keywords.getAttribute("href")).toBe("/recordings/keywords");
    expect(keywords.getAttribute("aria-current")).toBe("page");
    expect(schedules.getAttribute("aria-current")).toBeNull();
  });

  it("action を右端に出す", async () => {
    renderWithRouter(
      <RecordingsHead current="schedules" action={<button type="button">追加</button>} />,
    );
    expect(await screen.findByRole("button", { name: "追加" })).toBeTruthy();
  });

  it("action を渡さなければ領域を作らない", async () => {
    const { container } = renderWithRouter(<RecordingsHead current="schedules" />);
    await screen.findByRole("navigation", { name: t("recordings.tabsLabel") });
    expect(container.querySelector("button")).toBeNull();
  });
});
