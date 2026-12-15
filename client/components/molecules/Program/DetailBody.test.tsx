import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ProgramDetailBody from "./DetailBody.tsx";
import { genreLabel, genreOf } from "../../../lib/genre.ts";
import { sampleProgram, sampleServices } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";
import type { components } from "../../../lib/api/schema.d.ts";

type Program = components["schemas"]["MirakurunProgram"];

const full = {
  ...sampleProgram,
  name: "テスト番組",
  description: "番組の内容。",
  extended: { 出演者: "山田太郎" },
} as unknown as Program;

const bare = { ...full, description: undefined, extended: {} } as unknown as Program;

describe("ProgramDetailBody", () => {
  it("番組名を h2 で、説明と項目を出す", () => {
    render(<ProgramDetailBody program={full} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("テスト番組");
    expect(screen.getByText("番組の内容。")).toBeTruthy();
    expect(screen.getByText("出演者")).toBeTruthy();
    expect(screen.getByText("山田太郎")).toBeTruthy();
  });

  it("説明と項目が無ければ、その欄を出さない", () => {
    render(<ProgramDetailBody program={bare} />);
    expect(screen.queryByText("番組の内容。")).toBeNull();
    expect(screen.queryByRole("term")).toBeNull();
  });

  it("service があれば局名を出し、無ければ出さない", () => {
    const { rerender } = render(<ProgramDetailBody program={full} service={sampleServices[0]} />);
    expect(screen.getByText(sampleServices[0].name)).toBeTruthy();
    rerender(<ProgramDetailBody program={full} />);
    expect(screen.queryByText(sampleServices[0].name)).toBeNull();
  });

  it("airing のときだけ「放送中」のバッジを出す", () => {
    const { rerender } = render(<ProgramDetailBody program={full} airing />);
    expect(screen.getByText(t("program.detail.airing"))).toBeTruthy();
    rerender(<ProgramDetailBody program={full} />);
    expect(screen.queryByText(t("program.detail.airing"))).toBeNull();
  });

  it("genre のときだけ頭にジャンルのチップを出す", () => {
    const label = genreLabel(genreOf(full).key);
    const { rerender } = render(<ProgramDetailBody program={full} genre />);
    expect(screen.getByText(label)).toBeTruthy();
    rerender(<ProgramDetailBody program={full} />);
    expect(screen.queryByText(label)).toBeNull();
  });

  it("actions を出す", () => {
    render(<ProgramDetailBody program={full} actions={<button>操作</button>} />);
    expect(screen.getByRole("button", { name: "操作" })).toBeTruthy();
  });

  it("記号は番組名の見出しの外に出す", () => {
    render(<ProgramDetailBody program={{ ...full, name: "[字][デ]テスト番組" }} />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.textContent).toBe("テスト番組");
    expect(heading.contains(screen.getByText("字幕放送"))).toBe(false);
  });
});
