import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ChannelTypeTabList from "./ChannelTypeTabList.tsx";
import { CHANNEL_TYPES, channelTypeLabel } from "../../../lib/service.ts";

describe("ChannelTypeTabList", () => {
  it("全 channel type のタブを描画する", () => {
    render(<ChannelTypeTabList channelType="GR" onChangeChannelType={() => {}} />);
    for (const id of CHANNEL_TYPES) {
      expect(screen.getByText(channelTypeLabel(id))).toBeTruthy();
    }
  });

  it("別 channel type のタブをクリックすると onChangeChannelType が発火する", () => {
    const onChangeChannelType = vi.fn();
    render(<ChannelTypeTabList channelType="GR" onChangeChannelType={onChangeChannelType} />);
    fireEvent.click(screen.getByText(channelTypeLabel("BS")));
    expect(onChangeChannelType).toHaveBeenCalledTimes(1);
    expect(onChangeChannelType).toHaveBeenCalledWith("BS");
  });

  it("選択中の channel type だけ aria-pressed が true になる", () => {
    render(<ChannelTypeTabList channelType="GR" onChangeChannelType={() => {}} />);
    expect(screen.getByText(channelTypeLabel("GR")).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(channelTypeLabel("BS")).getAttribute("aria-pressed")).toBe("false");
  });
});
