import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import WatchPlayer from "./Player.tsx";
import styles from "./Player.module.css";
import { sampleLiveComments } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";

// Player.tsx は `import("mpegts.js")` (esm.sh URL) / `import("aribb24.js")` (npm)
// を動的 import する。mpegts.js は vitest.config.ts の test.alias でローカル
// スタブに解決させ、実行は下記 pending ローダー注入で止める (二重の安全策)。

// 外部ストリームライブラリ (esm.sh の mpegts.js / npm の aribb24.js) を読み込ま
// ないため、解決しない Promise を返すローダーを注入する。これで init() は await
// で停止し、controls UI だけが同期描画される。
const pending = () => new Promise<never>(() => {});

type Props = Parameters<typeof WatchPlayer>[0];

function baseProps(overrides: Partial<Props> = {}): Props {
  return {
    streamUrl: "/api/transcode/services/1024",
    audioTrackIndex: 0,
    onAudioTrackChange: () => {},
    audios: [
      { componentType: 1, isMain: true, langs: ["jpn"], samplingRate: 48000 },
      { componentType: 1, isMain: false, langs: ["eng"], samplingRate: 48000 },
    ],
    quality: "720p",
    onQualityChange: () => {},
    captionVisible: true,
    onCaptionToggle: () => {},
    serviceSelectedAt: 0,
    loadMpegts: pending as any,
    loadAribb24: pending as any,
    ...overrides,
  };
}

describe("WatchPlayer", () => {
  it("streamUrl 未指定なら視聴選択を促す placeholder を出す", () => {
    render(<WatchPlayer {...baseProps({ streamUrl: undefined })} />);
    expect(screen.getByText(t("watch.selectService"))).toBeTruthy();
  });

  it("streamUrl 指定で controls (ミュート/字幕/全画面/音声/画質) を描画する", () => {
    render(<WatchPlayer {...baseProps()} />);
    // 初期 muted=true なので「ミュート解除」ラベル。
    expect(screen.getByRole("button", { name: t("watch.player.unmute") })).toBeTruthy();
    expect(screen.getByRole("button", { name: t("watch.player.fullscreen") })).toBeTruthy();
    expect(screen.getByRole("button", { name: t("watch.audio.label") })).toBeTruthy();
    expect(screen.getByRole("button", { name: t("watch.quality.label") })).toBeTruthy();
    // 画質トリガーには quality 値が表示される。
    expect(screen.getByText("720p")).toBeTruthy();
  });

  it("ミュートトグルで aria-label が反転する", () => {
    render(<WatchPlayer {...baseProps()} />);
    const muteBtn = screen.getByRole("button", {
      name: t("watch.player.unmute"),
    });
    fireEvent.click(muteBtn);
    // unmute 後は「ミュート」ラベルに変わる。
    expect(screen.getByRole("button", { name: t("watch.player.mute") })).toBeTruthy();
  });

  it("字幕ボタンで onCaptionToggle が発火する", () => {
    const onCaptionToggle = vi.fn();
    render(<WatchPlayer {...baseProps({ onCaptionToggle })} />);
    // captionVisible=true なので「字幕 OFF」ラベル。
    fireEvent.click(screen.getByRole("button", { name: t("watch.caption.hide") }));
    expect(onCaptionToggle).toHaveBeenCalledTimes(1);
  });

  it("音声メニューを開いて副音声を選ぶと onAudioTrackChange が発火する", () => {
    const onAudioTrackChange = vi.fn();
    render(<WatchPlayer {...baseProps({ onAudioTrackChange })} />);
    fireEvent.click(screen.getByRole("button", { name: t("watch.audio.label") }));
    // index 1 = 副音声 (eng)。メニュー項目をクリックする。
    fireEvent.click(screen.getByText(`${t("watch.audio.sub")} (eng)`));
    expect(onAudioTrackChange).toHaveBeenCalledTimes(1);
    expect(onAudioTrackChange).toHaveBeenCalledWith(1);
  });

  it("画質メニューを開いて 480p を選ぶと onQualityChange が発火する", () => {
    const onQualityChange = vi.fn();
    render(<WatchPlayer {...baseProps({ onQualityChange })} />);
    fireEvent.click(screen.getByRole("button", { name: t("watch.quality.label") }));
    fireEvent.click(screen.getByText("480p"));
    expect(onQualityChange).toHaveBeenCalledTimes(1);
    expect(onQualityChange).toHaveBeenCalledWith("480p");
  });

  it("comments 未指定ならコメントオーバーレイと開閉タブを出さない", () => {
    render(<WatchPlayer {...baseProps()} />);
    expect(screen.queryByRole("button", { name: t("watch.live.overlayShow") })).toBeNull();
  });

  it("開閉タブでコメントオーバーレイが開閉する", () => {
    const { container } = render(<WatchPlayer {...baseProps({ comments: sampleLiveComments })} />);
    // 初期状態は閉 (aria-hidden) で、タブは「表示」ラベル。
    const overlay = container.querySelector("[aria-hidden]") as HTMLElement;
    expect(overlay.getAttribute("aria-hidden")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: t("watch.live.overlayShow") }));
    expect(overlay.getAttribute("aria-hidden")).toBe("false");
    expect(screen.getByText(sampleLiveComments[0].text)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: t("watch.live.overlayHide") }));
    expect(overlay.getAttribute("aria-hidden")).toBe("true");
  });

  it("pause されても (メディアキー等) 即座に再生へ戻し停止させない", () => {
    const { container } = render(<WatchPlayer {...baseProps()} />);
    const video = container.querySelector("video");
    expect(video).toBeTruthy();
    const playSpy = vi.spyOn(video!, "play").mockResolvedValue(undefined);
    fireEvent.pause(video!);
    expect(playSpy).toHaveBeenCalled();
  });

  describe("controls の自動非表示", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    const setup = () => {
      vi.useFakeTimers();
      const { container } = render(<WatchPlayer {...baseProps()} />);
      const player = container.querySelector(`.${styles.player}`) as HTMLElement;
      const visible = () => player.classList.contains(styles.controlsVisible);
      return { player, visible };
    };

    it("ポインタを動かすと表示され、2600ms 後に隠れる", () => {
      const { player, visible } = setup();
      expect(visible()).toBe(false);

      fireEvent.pointerMove(player);
      expect(visible()).toBe(true);

      act(() => {
        vi.advanceTimersByTime(2599);
      });
      expect(visible()).toBe(true);

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(visible()).toBe(false);
    });

    it("メニューを開いている間は隠れず、閉じると 2600ms 後に隠れる", () => {
      const { player, visible } = setup();
      fireEvent.pointerMove(player);
      fireEvent.click(screen.getByRole("button", { name: t("watch.audio.label") }));

      act(() => {
        vi.advanceTimersByTime(10000);
      });
      expect(visible()).toBe(true);

      // メニューを開いたままポインタを動かしても隠れない。
      fireEvent.pointerMove(player);
      act(() => {
        vi.advanceTimersByTime(10000);
      });
      expect(visible()).toBe(true);

      // トリガーを再度押してメニューを閉じる。
      fireEvent.click(screen.getByRole("button", { name: t("watch.audio.label") }));
      act(() => {
        vi.advanceTimersByTime(2599);
      });
      expect(visible()).toBe(true);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(visible()).toBe(false);
    });

    it("マウスがプレイヤーの外へ出るとすぐ隠れる", () => {
      const { player, visible } = setup();
      fireEvent.pointerMove(player);
      expect(visible()).toBe(true);

      fireEvent.pointerLeave(player, { pointerType: "mouse" });
      expect(visible()).toBe(false);
    });

    it("メニューを開いたままマウスが外へ出ると、メニューが閉じてすぐ隠れる", () => {
      const { player, visible } = setup();
      fireEvent.pointerMove(player);
      fireEvent.click(screen.getByRole("button", { name: t("watch.audio.label") }));
      expect(screen.queryByText(`${t("watch.audio.sub")} (eng)`)).toBeTruthy();

      fireEvent.pointerLeave(player, { pointerType: "mouse" });
      expect(visible()).toBe(false);
      expect(screen.queryByText(`${t("watch.audio.sub")} (eng)`)).toBeNull();

      // 閉じた後にタイマーが再表示や残留を起こさない。
      act(() => {
        vi.advanceTimersByTime(10000);
      });
      expect(visible()).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    });

    it("メニューの外を押すとメニューが閉じ、2600ms 後に隠れる", () => {
      const { player, visible } = setup();
      fireEvent.pointerMove(player);
      fireEvent.click(screen.getByRole("button", { name: t("watch.audio.label") }));

      fireEvent.pointerDown(player);
      expect(screen.queryByText(`${t("watch.audio.sub")} (eng)`)).toBeNull();
      act(() => {
        vi.advanceTimersByTime(2599);
      });
      expect(visible()).toBe(true);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(visible()).toBe(false);
    });

    it("メニュー内の項目やトリガーを押しても、外側押下の経路では閉じない", () => {
      const { player } = setup();
      fireEvent.pointerMove(player);
      const trigger = screen.getByRole("button", { name: t("watch.audio.label") });
      fireEvent.click(trigger);

      fireEvent.pointerDown(trigger);
      expect(screen.queryByText(`${t("watch.audio.sub")} (eng)`)).toBeTruthy();
      fireEvent.pointerDown(screen.getByText(`${t("watch.audio.sub")} (eng)`));
      expect(screen.queryByText(`${t("watch.audio.sub")} (eng)`)).toBeTruthy();
    });

    it("マウスがコントロールの上にある間は隠れず、出ると 2600ms 後に隠れる", () => {
      const { player, visible } = setup();
      const controls = player.querySelector(`.${styles.controls}`) as HTMLElement;
      fireEvent.pointerMove(player);
      fireEvent.pointerEnter(controls, { pointerType: "mouse" });

      act(() => {
        vi.advanceTimersByTime(10000);
      });
      expect(visible()).toBe(true);

      // コントロール上で動かしてもタイマーは張られない。
      fireEvent.pointerMove(controls, { pointerType: "mouse" });
      act(() => {
        vi.advanceTimersByTime(10000);
      });
      expect(visible()).toBe(true);

      // relatedTarget を指定しないと React は枠の外へ出たとみなし、player の leave も発火する。
      fireEvent.pointerLeave(controls, { pointerType: "mouse", relatedTarget: player });
      act(() => {
        vi.advanceTimersByTime(2599);
      });
      expect(visible()).toBe(true);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(visible()).toBe(false);
    });

    it("ボタンを押したまま外へ出ても、メニューが閉じてすぐ隠れる", () => {
      const { player, visible } = setup();
      fireEvent.pointerMove(player);
      fireEvent.click(screen.getByRole("button", { name: t("watch.audio.label") }));
      expect(screen.queryByText(`${t("watch.audio.sub")} (eng)`)).toBeTruthy();

      fireEvent.pointerLeave(player, { pointerType: "mouse", buttons: 1 });
      expect(visible()).toBe(false);
      expect(screen.queryByText(`${t("watch.audio.sub")} (eng)`)).toBeNull();
    });
  });
});
