import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import InfoTab from "./InfoTab.tsx";
import { genreOf, genreLabel } from "../../../lib/genre.ts";
import { t } from "../../../locales/i18n.ts";
import { sampleProgram, sampleServices } from "../../../lib/fixtures.ts";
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

const during = sampleProgram.startAt + 60 * 1000;

describe("InfoTab", () => {
  it("番組名・長さ・番組内容・項目を出す", () => {
    render(<InfoTab program={withExtended} now={during} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain(
      sampleProgram.name?.replace(/\[.\]/g, "").trim() ?? "",
    );
    const min = Math.round(sampleProgram.duration / 60000);
    expect(
      screen.getByText(new RegExp(t("program.duration", { min }).replace(/\(/g, "\\("))),
    ).toBeTruthy();
    expect(screen.getByText("番組の内容。")).toBeTruthy();
    expect(screen.getByText("出演者")).toBeTruthy();
    expect(screen.getByText("山田太郎")).toBeTruthy();
  });

  it("番組内容と項目が無ければ、その欄を出さない", () => {
    render(<InfoTab program={withoutExtended} now={during} />);
    expect(screen.queryByRole("term")).toBeNull();
    expect(screen.queryByText("番組の内容。")).toBeNull();
  });

  it("番組が無ければ「番組情報なし」を出す", () => {
    render(<InfoTab now={during} />);
    expect(screen.getByText(t("watch.noProgram"))).toBeTruthy();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("記号は番組名の見出しの外に出す", () => {
    render(
      <InfoTab program={{ ...withExtended, name: "[字][デ]" + sampleProgram.name }} now={during} />,
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.contains(screen.getByText("字幕放送"))).toBe(false);
    expect(heading.textContent).not.toContain("字幕放送");
  });

  it("局名・ジャンルと、放送中のバッジを出す", () => {
    render(<InfoTab program={withExtended} service={sampleServices[0]} now={during} />);
    expect(screen.getByText(sampleServices[0].name)).toBeTruthy();
    expect(screen.getByText(genreLabel(genreOf(withExtended).key))).toBeTruthy();
    expect(screen.getByText(t("program.detail.airing"))).toBeTruthy();
  });

  it("放送中でなければバッジを出さない", () => {
    render(
      <InfoTab
        program={withExtended}
        service={sampleServices[0]}
        now={sampleProgram.startAt - 1000}
      />,
    );
    expect(screen.queryByText(t("program.detail.airing"))).toBeNull();
  });

  it("操作のボタンを 1 つも出さない", () => {
    render(<InfoTab program={withExtended} service={sampleServices[0]} now={during} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
