import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import NowPlaying from "./NowPlaying.tsx";
import { t } from "../../../locales/i18n.ts";
import { sampleProgram, sampleServices } from "../../../lib/fixtures.ts";

const service = sampleServices[0];

describe("NowPlaying", () => {
  it("番組名を h2 で出し、押すと onOpenDetail を呼ぶ", () => {
    const onOpenDetail = vi.fn();
    render(
      <NowPlaying
        service={service}
        program={sampleProgram}
        now={sampleProgram.startAt}
        onOpenDetail={onOpenDetail}
      />,
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.textContent).toContain(sampleProgram.name ?? "");
    fireEvent.click(screen.getByRole("button"));
    expect(onOpenDetail).toHaveBeenCalledTimes(1);
  });

  it("onOpenDetail が無ければボタンを出さない", () => {
    render(<NowPlaying service={service} program={sampleProgram} now={sampleProgram.startAt} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("heading", { level: 2 })).toBeTruthy();
  });

  it("番組が無ければ「番組情報なし」と局名を出し、ボタンも見出しも出さない", () => {
    render(<NowPlaying service={service} now={0} onOpenDetail={() => {}} />);
    expect(screen.getByText(t("watch.nowPlaying.none"))).toBeTruthy();
    expect(screen.getByText(service.name)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("進み具合の幅は経過の割合で、範囲の外は 0 と 100% に収める", () => {
    const at = (now: number) => {
      const { container, unmount } = render(
        <NowPlaying service={service} program={sampleProgram} now={now} />,
      );
      const width = (container.querySelector("[aria-hidden] > div") as HTMLElement).style.width;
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
    expect((container.querySelector("[aria-hidden] > div") as HTMLElement).style.width).toBe("0%");
  });
});
