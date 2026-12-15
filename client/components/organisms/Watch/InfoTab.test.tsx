import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import InfoTab from "./InfoTab.tsx";
import { t } from "../../../locales/i18n.ts";
import { sampleProgram } from "../../../lib/fixtures.ts";
import type { components } from "../../../lib/api/schema.d.ts";

type Program = components["schemas"]["MirakurunProgram"];

const withExtended = {
  ...sampleProgram,
  description: "番組の内容。",
  extended: { 出演者: "山田太郎" },
} as unknown as Program;

const withoutExtended = {
  ...sampleProgram,
  description: undefined,
  extended: {},
} as unknown as Program;

describe("InfoTab", () => {
  it("番組名・長さ・番組内容・詳細情報を出す", () => {
    render(<InfoTab program={withExtended} />);
    expect(screen.getByRole("heading", { level: 3 }).textContent).toContain(
      sampleProgram.name?.replace(/\[.\]/g, "").trim() ?? "",
    );
    const min = Math.round(sampleProgram.duration / 60000);
    expect(
      screen.getByText(new RegExp(t("program.duration", { min }).replace(/\(/g, "\\("))),
    ).toBeTruthy();
    expect(screen.getByText("番組の内容。")).toBeTruthy();
    expect(screen.getByText(t("watch.info.extended"))).toBeTruthy();
    expect(screen.getByText("出演者")).toBeTruthy();
    expect(screen.getByText("山田太郎")).toBeTruthy();
  });

  it("番組内容と詳細情報が無ければ、その欄を出さない", () => {
    render(<InfoTab program={withoutExtended} />);
    expect(screen.queryByText(t("watch.info.extended"))).toBeNull();
    expect(screen.queryByText("番組の内容。")).toBeNull();
  });

  it("番組が無ければ「番組情報なし」を出す", () => {
    render(<InfoTab />);
    expect(screen.getByText(t("watch.noProgram"))).toBeTruthy();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("記号は番組名の見出しの外に出す", () => {
    render(<InfoTab program={{ ...withExtended, name: "[字][デ]" + sampleProgram.name }} />);
    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading.contains(screen.getByText("字幕放送"))).toBe(false);
    expect(heading.textContent).not.toContain("字幕放送");
  });
});
