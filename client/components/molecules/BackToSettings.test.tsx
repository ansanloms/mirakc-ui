import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import BackToSettings from "./BackToSettings.tsx";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { t } from "../../locales/i18n.ts";

describe("BackToSettings", () => {
  it("設定 (/settings) へのリンクを描画する", async () => {
    renderWithRouter(<BackToSettings />);
    const link = await screen.findByRole("link", { name: t("settings.title") });
    expect(link.getAttribute("href")).toBe("/settings");
  });
});
