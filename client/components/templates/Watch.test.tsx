import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import Watch from "./Watch.tsx";

// Watch -> WatchPlayer は `import("mpegts.js")` を持つ。mpegts.js は
// vitest.config.ts の test.alias でローカルスタブに解決させる。加えて streamUrl を
// 未指定にして Player を placeholder 経路で描画し、実行時の動的 import も走らせ
// ない (Watch は loadMpegts/loadAribb24 を Player に素通ししないため)。
import type { ChannelEntry } from "../organisms/Watch/SelectTab.tsx";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { t } from "../../locales/i18n.ts";
import { sampleLiveComments, samplePrograms, sampleServices } from "../../lib/fixtures.ts";

// Watch template は WatchPlayer に loadMpegts/loadAribb24 を素通ししない。
// そのため streamUrl を未指定にして Player を placeholder 経路で描画し、
// 動的 import (esm.sh の mpegts.js) が走らないようにする。
const channels: ChannelEntry[] = [
  {
    service: sampleServices[0],
    program: samplePrograms[0],
    progress: 0.3,
  },
  {
    service: sampleServices[2],
    progress: 0,
  },
];

function setup(overrides: Partial<Parameters<typeof Watch>[0]> = {}) {
  const onChangeTab = vi.fn();
  const result = renderWithRouter(
    <Watch
      streamUrl={undefined}
      audioTrackIndex={0}
      onAudioTrackChange={() => {}}
      audios={[]}
      quality="720p"
      onQualityChange={() => {}}
      captionVisible
      onCaptionToggle={() => {}}
      serviceSelectedAt={0}
      now={samplePrograms[0].startAt}
      channelType="GR"
      onChangeChannelType={() => {}}
      channels={channels}
      onSelectService={() => {}}
      tab="select"
      onChangeTab={onChangeTab}
      comments={[]}
      liveStatus="unconfigured"
      liveSources={[]}
      onReconnectLive={() => {}}
      settingsLinkProps={{ to: "/settings" }}
      {...overrides}
    />,
  );
  return { onChangeTab, ...result };
}

describe("Watch template", () => {
  it("loading の間は骨組みを出し、タブの中身 (局の一覧) は出さない", async () => {
    const { container } = setup({ loading: true, channels: [] });
    expect((await screen.findByRole("status")).textContent).toBe(t("watch.buffering.label"));
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.getByRole("button", { name: t("watch.tab.select") })).toBeTruthy();
  });

  it("error ならエラーと再試行を出し、再試行で onRetry が呼ばれる。プレイヤーとタブは描かない", async () => {
    const onRetry = vi.fn();
    setup({ error: true, onRetry, channels: [] });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(t("watch.loadFailed"));
    expect(alert.textContent).toContain(t("common.loadFailedDescription"));
    fireEvent.click(screen.getByRole("button", { name: t("common.retry") }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: t("watch.tab.select") })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("loading の間もタブを押すと onChangeTab が呼ばれる", async () => {
    const { onChangeTab } = setup({ loading: true, channels: [] });
    fireEvent.click(await screen.findByRole("button", { name: t("watch.tab.live") }));
    expect(onChangeTab).toHaveBeenCalledWith("live");
  });

  it("loading で tab=live でも骨組みを出し、選択中の印は実況に付く", async () => {
    const { container } = setup({ loading: true, channels: [], tab: "live" });
    expect((await screen.findByRole("status")).textContent).toBe(t("watch.buffering.label"));
    expect(
      screen.getByRole("button", { name: t("watch.tab.live") }).getAttribute("aria-current"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: t("watch.tab.select") }).getAttribute("aria-current"),
    ).toBeNull();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it("右パネルのタブを 3 つ描画する", async () => {
    setup();
    expect(await screen.findByRole("button", { name: t("watch.tab.select") })).toBeTruthy();
    expect(screen.getByRole("button", { name: t("watch.tab.live") })).toBeTruthy();
    expect(screen.getByRole("button", { name: t("watch.tab.info") })).toBeTruthy();
  });

  it("info タブでは放送中の番組の情報を出す", async () => {
    setup({ tab: "info", service: sampleServices[0], program: samplePrograms[0] });
    // NowPlaying と番組情報タブの番組名の h2 が 1 つずつ。
    expect(await screen.findAllByRole("heading", { level: 2 })).toHaveLength(2);
  });

  it("info タブで番組が無ければ「番組情報なし」を出す", async () => {
    setup({ tab: "info" });
    expect(await screen.findByText(t("watch.noProgram"))).toBeTruthy();
  });

  it("局があれば番組情報 (NowPlaying) を出し、h1 は出さない", async () => {
    setup({
      service: sampleServices[0],
      program: samplePrograms[0],
    });
    expect(await screen.findByRole("heading", { level: 2 })).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("局が未選択なら番組情報を出さない", async () => {
    setup();
    await screen.findByRole("button", { name: t("watch.tab.select") });
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("streamUrl 未指定なら Player は placeholder を出す (esm.sh を読まない)", async () => {
    setup();
    expect(await screen.findByText(t("watch.selectService"))).toBeTruthy();
  });

  it("select タブの内容 (放送局名) が描画される", async () => {
    setup();
    expect(await screen.findByText("NHK総合")).toBeTruthy();
  });

  it("番組情報の無い局も一覧に出る", async () => {
    setup();
    expect(await screen.findByText(sampleServices[2].name!)).toBeTruthy();
    expect(screen.getByText(t("watch.noProgram"))).toBeTruthy();
  });

  it("右パネルのタブクリックで onChangeTab が発火する", async () => {
    const { onChangeTab } = setup();
    fireEvent.click(await screen.findByRole("button", { name: t("watch.tab.live") }));
    expect(onChangeTab).toHaveBeenCalledWith("live");
  });

  it("局が未選択 (idle) なら実況のタブに件数を出さない", async () => {
    setup({ liveStatus: "idle", comments: sampleLiveComments });
    const tab = await screen.findByRole("button", { name: new RegExp(t("watch.tab.live")) });
    expect(tab.textContent).not.toContain(String(sampleLiveComments.length));
  });

  it("接続中 (connected) なら実況のタブに件数を出す", async () => {
    setup({ liveStatus: "connected", comments: sampleLiveComments });
    const tab = await screen.findByRole("button", { name: new RegExp(t("watch.tab.live")) });
    expect(tab.textContent).toContain(String(sampleLiveComments.length));
  });
});
