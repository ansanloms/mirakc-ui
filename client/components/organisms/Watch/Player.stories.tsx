import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import WatchPlayer from "./Player.tsx";
import { sampleLiveComments, sampleProgram, sampleServices } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";

// 実ストリームの代わりに、canvas の縞模様を <video> へ流す偽の mpegts.js / aribb24.js。
// blur (backdrop-filter) と影は背面に絵が無いと差が見えないため、映像として絵を出す。
const loadFakeMpegts = async () => {
  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = `hsl(${i * 22} 80% ${i % 2 === 0 ? 55 : 35}%)`;
      ctx.fillRect((w / 16) * i, 0, w / 16 + 1, h);
    }
  };
  const player = {
    on: () => {},
    load: () => {},
    play: () => {},
    pause: () => {},
    unload: () => {},
    destroy: () => {},
    detachMediaElement: () => {},
    attachMediaElement: (el: HTMLVideoElement) => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext("2d")!;
      draw(ctx, canvas.width, canvas.height);
      // 静止画でもフレームが流れるよう定期的に描き直す。
      const timer = setInterval(() => draw(ctx, canvas.width, canvas.height), 100);
      const stream = canvas.captureStream(10);
      player.destroy = () => {
        clearInterval(timer);
        stream.getTracks().forEach((t) => t.stop());
        el.srcObject = null;
      };
      el.srcObject = stream;
      el.play().catch(() => {});
    },
  };
  return {
    default: { isSupported: () => true, Events: {}, createPlayer: () => player },
  } as unknown as typeof import("mpegts.js");
};

const loadFakeAribb24 = async () => {
  class Controller {
    attachFeeder() {}
    attachRenderer() {}
    attachMedia() {}
    detachMedia() {}
    detachFeeder() {}
    detachRenderer() {}
    show() {}
    hide() {}
  }
  class Stub {
    destroy() {}
  }
  return {
    Controller,
    MPEGTSFeeder: Stub,
    CanvasMainThreadRenderer: Stub,
  } as unknown as typeof import("aribb24.js");
};

// 読み込みが終わらないローダー。受信中 (バッファ中) の表示で止める。
const loadNever = () => new Promise<never>(() => {});

// ポインタ移動でコントロールを出す。
const revealControls = (canvasElement: HTMLElement) => {
  const player = canvasElement.querySelector("video")!.parentElement!;
  player.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
};

const meta = {
  title: "organisms/Watch/Player",
  component: WatchPlayer,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "80rem", margin: "0 auto" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    streamUrl: undefined,
    audioTrackIndex: 0,
    onAudioTrackChange: () => {},
    audios: [],
    quality: "720p",
    onQualityChange: () => {},
    captionVisible: true,
    onCaptionToggle: () => {},
    serviceSelectedAt: 0,
    program: sampleProgram,
    service: sampleServices[1],
  },
} satisfies Meta<typeof WatchPlayer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** ストリーム未選択時のプレースホルダ。 */
export const Placeholder: Story = {
  args: { program: undefined, service: undefined },
};

/**
 * ジャンルグラデの stage + クローム (ホバー/フォーカスで表示)。
 * streamUrl はダミーのため実映像は出ない。
 */
export const Live: Story = {
  args: { streamUrl: "https://example.invalid/stream.ts" },
};

/**
 * 実況コメントオーバーレイ付き。右端の開閉タブ (ホバーで表示) でコメントが
 * スライドインする。
 */
export const WithComments: Story = {
  args: {
    streamUrl: "https://example.invalid/stream.ts",
    comments: sampleLiveComments,
  },
};

const withPicture = {
  streamUrl: "https://example.invalid/stream.ts",
  loadMpegts: loadFakeMpegts,
  loadAribb24: loadFakeAribb24,
  audios: [
    { componentType: 1, isMain: true, langs: ["jpn"], samplingRate: 48000 },
    { componentType: 1, isMain: false, langs: ["eng"], samplingRate: 48000 },
  ],
};

/** 受信中の表示 (スピナーと文字)。読み込みが終わらないローダーで止める。 */
export const Buffering: Story = {
  args: {
    streamUrl: "https://example.invalid/stream.ts",
    loadMpegts: loadNever as never,
    loadAribb24: loadNever as never,
  },
};

/** コントロールを出し、「音声と画質」のメニューを開いた状態。背面は縞模様の映像。 */
export const MenuOpen: Story = {
  args: withPicture,
  play: async ({ canvasElement }) => {
    revealControls(canvasElement);
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: t("watch.settings.label") }),
    );
    await expect(
      within(canvasElement).getByRole("menuitemradio", { name: `${t("watch.audio.sub")} (eng)` }),
    ).toBeInTheDocument();
  },
};

/** 音声が 1 つの番組。音声の節は 1 項目で出る。 */
export const MenuOpenSingleAudio: Story = {
  args: { ...withPicture, audios: withPicture.audios.slice(0, 1) },
  play: async ({ canvasElement }) => {
    revealControls(canvasElement);
    await userEvent.click(
      await within(canvasElement).findByRole("button", { name: t("watch.settings.label") }),
    );
    await expect(
      within(canvasElement).getByRole("group", { name: t("watch.audio.label") }),
    ).toBeInTheDocument();
  },
};

/**
 * 実況コメントの開閉つまみを出した状態。背面は縞模様の映像。
 * つまみは操作が止まって 2.6 秒で隠れるため、キーボードフォーカスで出し続ける。
 */
export const CommentsToggle: Story = {
  args: { ...withPicture, comments: sampleLiveComments },
  play: async ({ canvasElement }) => {
    const toggle = await within(canvasElement).findByRole("button", {
      name: t("watch.live.overlayShow"),
    });
    // プレイヤー枠 (tabIndex=0)、つまみの順にフォーカスが移る。
    await userEvent.tab();
    await userEvent.tab();
    await expect(toggle).toHaveFocus();
  },
};
