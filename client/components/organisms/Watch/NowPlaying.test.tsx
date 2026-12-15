import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import NowPlaying from "./NowPlaying.tsx";
import { t } from "../../../locales/i18n.ts";
import { sampleProgram, sampleServices } from "../../../lib/fixtures.ts";

const service = sampleServices[0];

describe("NowPlaying", () => {
  it("番組名を h2 で出し、ボタンは出さない", () => {
    render(<NowPlaying service={service} program={sampleProgram} now={sampleProgram.startAt} />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.textContent).toContain(sampleProgram.name ?? "");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("番組が無ければ「番組情報なし」と局名を出し、ボタンも見出しも出さない", () => {
    render(<NowPlaying service={service} now={0} />);
    expect(screen.getByText(t("watch.noProgram"))).toBeTruthy();
    expect(screen.getByText(service.name)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("進み具合の幅は経過の割合で、範囲の外は 0 と 100% に収める", () => {
    const at = (now: number) => {
      const { container, unmount } = render(
        <NowPlaying service={service} program={sampleProgram} now={now} />,
      );
      const width = (container.querySelector("[aria-hidden] > span") as HTMLElement).style.width;
      unmount();
      return width;
    };
    expect(at(sampleProgram.startAt + sampleProgram.duration / 2)).toBe("50%");
    expect(at(sampleProgram.startAt - 1000)).toBe("0%");
    expect(at(sampleProgram.startAt + sampleProgram.duration * 2)).toBe("100%");
  });

  it("番組の長さが 0 なら進み具合の幅は 0% にする", () => {
    const { container } = render(
      <NowPlaying
        service={service}
        program={{ ...sampleProgram, duration: 0 }}
        now={sampleProgram.startAt + 1000}
      />,
    );
    expect((container.querySelector("[aria-hidden] > span") as HTMLElement).style.width).toBe("0%");
  });

  it("記号は番組名の見出しの外に出す", () => {
    const marked = { ...sampleProgram, name: "[字][デ]" + sampleProgram.name };
    render(<NowPlaying service={service} program={marked} now={sampleProgram.startAt} />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.contains(screen.getByText("字幕放送"))).toBe(false);
    expect(heading.textContent).not.toContain("字幕放送");
  });
});
