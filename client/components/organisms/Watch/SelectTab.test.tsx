import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import SelectTab from "./SelectTab.tsx";
import type { ChannelEntry } from "./SelectTab.tsx";
import { t } from "../../../locales/i18n.ts";
import { samplePrograms, sampleServices } from "../../../lib/fixtures.ts";

// NHK総合 (sampleServices[0]) を放送中番組付きで 1 行。
const channels: ChannelEntry[] = [
  {
    service: sampleServices[0],
    program: samplePrograms[0],
    nextProgram: samplePrograms[1],
    progress: 0.4,
  },
  {
    service: sampleServices[1],
    program: samplePrograms[3],
    progress: 0.1,
  },
  {
    service: sampleServices[2],
    progress: 0,
  },
];

describe("SelectTab", () => {
  it("次の番組を行へ渡す", () => {
    render(
      <SelectTab
        channelType="GR"
        onChangeChannelType={() => {}}
        channels={channels}
        onSelect={() => {}}
      />,
    );
    expect(
      screen.getByText(t("watch.select.next", { title: samplePrograms[1].name! })),
    ).toBeTruthy();
  });

  it("channel type タブ (地上波/BS/CS/スカパー！) を描画する", () => {
    render(
      <SelectTab
        channelType="GR"
        onChangeChannelType={() => {}}
        channels={channels}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "地上波" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "BS" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "CS" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "スカパー！" })).toBeTruthy();
  });

  it("チャンネル行 (放送局名 + 番組名) を描画する", () => {
    render(
      <SelectTab
        channelType="GR"
        onChangeChannelType={() => {}}
        channels={channels}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText("NHK総合")).toBeTruthy();
    expect(screen.getByText("ニュース７")).toBeTruthy();
  });

  it("番組情報の無い局も「番組情報なし」で一覧に出る", () => {
    render(
      <SelectTab
        channelType="GR"
        onChangeChannelType={() => {}}
        channels={channels}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText(sampleServices[2].name!)).toBeTruthy();
    expect(screen.getByText(t("watch.noProgram"))).toBeTruthy();
  });

  it("channel type 切替ボタンで onChangeChannelType がその id で発火する", () => {
    const onChangeChannelType = vi.fn();
    render(
      <SelectTab
        channelType="GR"
        onChangeChannelType={onChangeChannelType}
        channels={channels}
        onSelect={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BS" }));
    expect(onChangeChannelType).toHaveBeenCalledWith("BS");
  });

  it("チャンネル行クリックで onSelect が service を引数に発火する", () => {
    const onSelect = vi.fn();
    render(
      <SelectTab
        channelType="GR"
        onChangeChannelType={() => {}}
        channels={channels}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByText("ニュース７"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].name).toBe("NHK総合");
  });

  it("放送局が無い channel type は State (空状態) を出す", () => {
    render(
      <SelectTab
        channelType="BS"
        onChangeChannelType={() => {}}
        channels={[]}
        onSelect={() => {}}
      />,
    );
    // channelTypeLabel(BS) でメッセージが組まれる。
    expect(screen.getByText(t("watch.empty.title", { channelType: "BS" }))).toBeTruthy();
  });
});
