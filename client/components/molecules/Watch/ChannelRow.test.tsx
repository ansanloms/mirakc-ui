import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ChannelRow from "./ChannelRow.tsx";
import { buildSamplePrograms, sampleServices } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";

const base = 1736900000000;
const programs = buildSamplePrograms(base);
const service = sampleServices[0];
const program = programs[0];

function setup(props: Partial<Parameters<typeof ChannelRow>[0]> = {}) {
  return render(
    <ChannelRow
      service={service}
      program={program}
      progress={0.5}
      active={false}
      onSelect={() => {}}
      {...props}
    />,
  );
}

describe("ChannelRow", () => {
  it("局名と番組名を描画する", () => {
    setup();
    expect(screen.getByText(service.name!)).toBeTruthy();
    expect(screen.getByText(program.name!)).toBeTruthy();
  });

  it("押すと onSelect が一度だけ呼ばれる", () => {
    const onSelect = vi.fn();
    setup({ onSelect });
    screen.getByRole("button").click();
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("視聴中の行だけ aria-current が付く", () => {
    const { unmount } = setup();
    expect(screen.getByRole("button").getAttribute("aria-current")).toBeNull();
    unmount();
    setup({ active: true });
    expect(screen.getByRole("button").getAttribute("aria-current")).toBe("true");
  });

  it("番組が無ければ「番組情報なし」を出し、棒は出さない", () => {
    const { container } = setup({ program: undefined });
    expect(screen.getByText(t("watch.noProgram"))).toBeTruthy();
    expect(screen.getByText(service.name!)).toBeTruthy();
    expect(container.querySelector("[aria-hidden]")).toBeNull();
  });

  it("進み具合の幅は割合で、範囲の外は 0 と 100% に収める", () => {
    const width = (progress: number) => {
      const { container, unmount } = setup({ progress });
      const fill = container.querySelector("[aria-hidden] > span") as HTMLElement;
      const value = fill.style.width;
      unmount();
      return value;
    };
    expect(width(0.5)).toBe("50%");
    expect(width(-1)).toBe("0%");
    expect(width(2)).toBe("100%");
  });
});
