import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import WatchPlayer from "./Player.tsx";
import styles from "./Player.module.css";
import { sampleLiveComments } from "../../../lib/fixtures.ts";
import { t } from "../../../locales/i18n.ts";
import { commentSourceTag } from "../../../lib/comment-source.ts";
import { formatYmdHms } from "../../../lib/datetime.ts";
import { captureFrame } from "./screenshot.ts";

// jsdom は canvas を描けないので、フレームの合成は差し替える。
vi.mock("./screenshot.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./screenshot.ts")>()),
  captureFrame: vi.fn(),
}));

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

// mpegts.js の ERROR を 1 回流す偽ローダー。createPlayer の呼び出し回数を数える。
function errorLoader(detail?: [string, string]) {
  const createPlayer = vi.fn(() => ({
    on: (event: string, handler: (type?: string, detail?: string) => void) => {
      if (event === "error") {
        setTimeout(() => handler(detail?.[0], detail?.[1]), 0);
      }
    },
    load: () => {},
    play: () => {},
    pause: () => {},
    unload: () => {},
    destroy: () => {},
    detachMediaElement: () => {},
    attachMediaElement: () => {},
  }));
  const loadMpegts = async () =>
    ({
      default: { isSupported: () => true, Events: { ERROR: "error" }, createPlayer },
    }) as any;
  // aribb24 は Controller 等を new するだけなので、空のクラスで足りる。
  class Stub {
    attachFeeder() {}
    attachRenderer() {}
    attachMedia() {}
    detachMedia() {}
    detachFeeder() {}
    detachRenderer() {}
    show() {}
    hide() {}
    destroy() {}
  }
  const loadAribb24 = async () =>
    ({ Controller: Stub, MPEGTSFeeder: Stub, CanvasMainThreadRenderer: Stub }) as any;
  return { createPlayer, loadMpegts, loadAribb24 };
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
    const trigger = screen.getByRole("button", { name: t("watch.settings.label") });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    // 「音声と画質」のボタンには今の画質が表示される。
    expect(trigger.textContent).toBe("720p");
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

  it("「音声と画質」のメニューを開くと、画質と音声の 2 つの節が出る", () => {
    render(<WatchPlayer {...baseProps()} />);
    const trigger = screen.getByRole("button", { name: t("watch.settings.label") });
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("menu", { name: t("watch.settings.label") })).toBeTruthy();
    const quality = screen.getByRole("group", { name: t("watch.quality.label") });
    const audio = screen.getByRole("group", { name: t("watch.audio.label") });
    expect(within(quality).getAllByRole("menuitemradio")).toHaveLength(3);
    expect(
      within(quality)
        .getAllByRole("menuitemradio")
        .map((r) => r.textContent),
    ).toEqual(["1080p", "720p", "480p"]);
    expect(within(audio).getAllByRole("menuitemradio")).toHaveLength(2);
    expect(
      within(quality).getByRole("menuitemradio", { name: "720p" }).getAttribute("aria-checked"),
    ).toBe("true");
  });

  it("副音声を選ぶと onAudioTrackChange が発火してメニューが閉じる", () => {
    const onAudioTrackChange = vi.fn();
    render(<WatchPlayer {...baseProps({ onAudioTrackChange })} />);
    fireEvent.click(screen.getByRole("button", { name: t("watch.settings.label") }));
    // index 1 = 副音声 (eng)。
    fireEvent.click(screen.getByRole("menuitemradio", { name: `${t("watch.audio.sub")} (eng)` }));
    expect(onAudioTrackChange).toHaveBeenCalledTimes(1);
    expect(onAudioTrackChange).toHaveBeenCalledWith(1);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("480p を選ぶと onQualityChange が発火してメニューが閉じる", () => {
    const onQualityChange = vi.fn();
    render(<WatchPlayer {...baseProps({ onQualityChange })} />);
    fireEvent.click(screen.getByRole("button", { name: t("watch.settings.label") }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "480p" }));
    expect(onQualityChange).toHaveBeenCalledTimes(1);
    expect(onQualityChange).toHaveBeenCalledWith("480p");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("音声が 1 つでも音声の節を出す", () => {
    render(
      <WatchPlayer
        {...baseProps({
          audios: [{ componentType: 1, isMain: true, langs: ["jpn"], samplingRate: 48000 }],
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: t("watch.settings.label") }));
    const audio = screen.getByRole("group", { name: t("watch.audio.label") });
    expect(within(audio).getAllByRole("menuitemradio")).toHaveLength(1);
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

  it("取得元が 1 つでも映像上のコメントに取得元ラベルを出す", () => {
    const nicoliveOnly = sampleLiveComments.filter((c) => c.source === "nicolive");
    render(<WatchPlayer {...baseProps({ comments: nicoliveOnly })} />);
    expect(screen.getAllByText(commentSourceTag("nicolive")).length).toBe(nicoliveOnly.length);
  });

  it("読み込み中は「映像を準備しています」を出し、局名の受信中表示は出さない", () => {
    render(<WatchPlayer {...baseProps()} />);
    expect(screen.getByRole("status").textContent).toBe(t("watch.buffering.label"));
    expect(screen.queryByText(/受信中/)).toBeNull();
  });

  it("エラーで題・説明・コード・再試行を出し、再試行で再受信する", async () => {
    const { createPlayer, loadMpegts, loadAribb24 } = errorLoader(["NetworkError", "Exception"]);
    render(
      <WatchPlayer
        {...baseProps({ loadMpegts: loadMpegts as any, loadAribb24: loadAribb24 as any })}
      />,
    );
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(t("watch.error.title"))).toBeTruthy();
    expect(within(alert).getByText(t("watch.error.description"))).toBeTruthy();
    expect(
      within(alert).getByText(t("watch.error.code", { detail: "NetworkError / Exception" })),
    ).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();

    await waitFor(() => expect(createPlayer).toHaveBeenCalledTimes(1));
    fireEvent.click(within(alert).getByRole("button", { name: t("watch.error.retry") }));
    // 押した直後はエラーが消え、読み込み中に戻る。
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe(t("watch.buffering.label"));
    await waitFor(() => expect(createPlayer).toHaveBeenCalledTimes(2));
  });

  it("コードの無いエラーではコードを出さない", async () => {
    const { loadMpegts, loadAribb24 } = errorLoader();
    render(
      <WatchPlayer
        {...baseProps({ loadMpegts: loadMpegts as any, loadAribb24: loadAribb24 as any })}
      />,
    );
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByRole("button", { name: t("watch.error.retry") })).toBeTruthy();
    expect(within(alert).getByText(t("watch.error.title"))).toBeTruthy();
    expect(within(alert).queryByText(/エラーコード/)).toBeNull();
  });

  it("MSE 非対応のエラーは題と説明だけで、再試行を出さない", async () => {
    const { loadAribb24 } = errorLoader();
    const loadMpegts = async () =>
      ({
        default: { isSupported: () => false, Events: { ERROR: "error" }, createPlayer: vi.fn() },
      }) as any;
    render(<WatchPlayer {...baseProps({ loadMpegts, loadAribb24: loadAribb24 as any })} />);
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(t("watch.error.title"))).toBeTruthy();
    expect(within(alert).getByText(t("watch.error.mseNotSupported"))).toBeTruthy();
    expect(within(alert).queryByRole("button", { name: t("watch.error.retry") })).toBeNull();
    expect(within(alert).queryByText(/エラーコード/)).toBeNull();
  });

  it("pause されても (メディアキー等) 即座に再生へ戻し停止させない", () => {
    const { container } = render(<WatchPlayer {...baseProps()} />);
    const video = container.querySelector("video");
    expect(video).toBeTruthy();
    const playSpy = vi.spyOn(video!, "play").mockResolvedValue(undefined);
    fireEvent.pause(video!);
    expect(playSpy).toHaveBeenCalled();
  });

  describe("全画面", () => {
    // jsdom に requestFullscreen は無いので、プレイヤーの枠に stub を当てる。
    const setup = (
      requestFullscreen: () => Promise<void>,
      lockOrientation: () => Promise<void>,
    ) => {
      const { container } = render(<WatchPlayer {...baseProps({ lockOrientation })} />);
      const player = container.querySelector(`.${styles.player}`) as HTMLElement;
      player.requestFullscreen = requestFullscreen;
      fireEvent.click(screen.getByRole("button", { name: t("watch.player.fullscreen") }));
    };

    it("全画面にしたあとで向きの固定を呼ぶ", async () => {
      const calls: string[] = [];
      const requestFullscreen = vi.fn(async () => {
        calls.push("fullscreen");
      });
      const lockOrientation = vi.fn(async () => {
        calls.push("lock");
      });
      setup(requestFullscreen, lockOrientation);
      await waitFor(() => expect(lockOrientation).toHaveBeenCalledTimes(1));
      expect(calls).toEqual(["fullscreen", "lock"]);
    });

    it("向きの固定が失敗しても例外にしない", async () => {
      const lockOrientation = vi.fn(() => Promise.reject(new Error("NotSupportedError")));
      setup(async () => {}, lockOrientation);
      await waitFor(() => expect(lockOrientation).toHaveBeenCalledTimes(1));
      // 未処理の reject が残れば Vitest が実行エラーとして拾うので、1 tick 進めるだけでよい。
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    it("全画面にできなければ向きを固定しない", async () => {
      const requestFullscreen = vi.fn(() => Promise.reject(new Error("TypeError")));
      const lockOrientation = vi.fn(async () => {});
      setup(requestFullscreen, lockOrientation);
      await waitFor(() => expect(requestFullscreen).toHaveBeenCalledTimes(1));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(lockOrientation).not.toHaveBeenCalled();
    });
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
      fireEvent.click(screen.getByRole("button", { name: t("watch.settings.label") }));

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
      fireEvent.click(screen.getByRole("button", { name: t("watch.settings.label") }));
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
      fireEvent.click(screen.getByRole("button", { name: t("watch.settings.label") }));
      expect(screen.queryByRole("menu")).toBeTruthy();

      fireEvent.pointerLeave(player, { pointerType: "mouse" });
      expect(visible()).toBe(false);
      expect(screen.queryByRole("menu")).toBeNull();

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
      fireEvent.click(screen.getByRole("button", { name: t("watch.settings.label") }));

      fireEvent.pointerDown(player);
      expect(screen.queryByRole("menu")).toBeNull();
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
      const trigger = screen.getByRole("button", { name: t("watch.settings.label") });
      fireEvent.click(trigger);

      fireEvent.pointerDown(trigger);
      expect(screen.queryByRole("menu")).toBeTruthy();
      fireEvent.pointerDown(screen.getByRole("menuitemradio", { name: "480p" }));
      expect(screen.queryByRole("menu")).toBeTruthy();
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
      fireEvent.click(screen.getByRole("button", { name: t("watch.settings.label") }));
      expect(screen.queryByRole("menu")).toBeTruthy();

      fireEvent.pointerLeave(player, { pointerType: "mouse", buttons: 1 });
      expect(visible()).toBe(false);
      expect(screen.queryByRole("menu")).toBeNull();
    });
  });

  describe("スクリーンショット", () => {
    it("ボタンで撮影し、注入した時刻のファイル名で保存する", async () => {
      const blob = new Blob(["png"]);
      vi.mocked(captureFrame).mockResolvedValueOnce(blob);
      const saveScreenshot = vi.fn();
      const now = () => Temporal.Instant.from("2026-12-16T03:04:05Z").epochMilliseconds;
      render(<WatchPlayer {...baseProps({ saveScreenshot, now })} />);

      fireEvent.click(screen.getByRole("button", { name: t("watch.player.screenshot") }));
      await waitFor(() => expect(saveScreenshot).toHaveBeenCalledTimes(1));
      expect(saveScreenshot).toHaveBeenCalledWith(blob, `mirakc-ui-${formatYmdHms(now())}.png`);
    });

    it("フレームが取れなければ保存しない", async () => {
      vi.mocked(captureFrame).mockResolvedValueOnce(null);
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      const saveScreenshot = vi.fn();
      render(<WatchPlayer {...baseProps({ saveScreenshot })} />);

      fireEvent.click(screen.getByRole("button", { name: t("watch.player.screenshot") }));
      await waitFor(() => expect(error).toHaveBeenCalled());
      expect(saveScreenshot).not.toHaveBeenCalled();
      error.mockRestore();
    });

    it("字幕 OFF なら字幕 canvas を渡さない", async () => {
      vi.mocked(captureFrame).mockResolvedValueOnce(null);
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      render(<WatchPlayer {...baseProps({ captionVisible: false })} />);

      fireEvent.click(screen.getByRole("button", { name: t("watch.player.screenshot") }));
      await waitFor(() => expect(captureFrame).toHaveBeenCalled());
      expect(vi.mocked(captureFrame).mock.lastCall?.[0].captionCanvas).toBeNull();
      await waitFor(() => expect(error).toHaveBeenCalled());
      error.mockRestore();
    });
  });

  describe("Picture-in-Picture", () => {
    // close() で pagehide を発火する、別 document を持つ偽の小窓。
    function fakePip() {
      const doc = document.implementation.createHTMLDocument("pip");
      const target = new EventTarget();
      const win = {
        document: doc,
        addEventListener: target.addEventListener.bind(target),
        removeEventListener: target.removeEventListener.bind(target),
        dispatchEvent: target.dispatchEvent.bind(target),
        close: () => target.dispatchEvent(new Event("pagehide")),
      } as unknown as Window;
      return { doc, win, api: { requestWindow: vi.fn(async () => win) } };
    }

    it("documentPictureInPicture が null ならボタンを出さない", () => {
      render(<WatchPlayer {...baseProps({ documentPictureInPicture: null })} />);
      expect(screen.queryByRole("button", { name: t("watch.player.pip") })).toBeNull();
    });

    it("ボタンで .player が小窓へ移り、pagehide で戻る", async () => {
      const { doc, win, api } = fakePip();
      const onCaptionToggle = vi.fn();
      const { container } = render(
        <WatchPlayer {...baseProps({ documentPictureInPicture: api, onCaptionToggle })} />,
      );
      const player = container.querySelector(`.${styles.player}`) as HTMLElement;

      fireEvent.click(screen.getByRole("button", { name: t("watch.player.pip") }));
      await waitFor(() => expect(doc.body.contains(player)).toBe(true));
      expect(container.contains(player)).toBe(false);
      expect(screen.getByText(t("watch.player.pipActive"))).toBeTruthy();
      expect(screen.queryByRole("button", { name: t("watch.player.fullscreen") })).toBeNull();

      // portal のイベントは小窓へ移した後も届く。
      // defaultView の無い document には fireEvent を使えないので、素の click() を使う。
      act(() => {
        (
          doc.body.querySelector(`[aria-label="${t("watch.caption.hide")}"]`) as HTMLElement
        ).click();
      });
      expect(onCaptionToggle).toHaveBeenCalledTimes(1);

      act(() => {
        win.dispatchEvent(new Event("pagehide"));
      });
      expect(container.contains(player)).toBe(true);
      expect(screen.queryByText(t("watch.player.pipActive"))).toBeNull();
    });

    it("小窓を閉じると、開いていたメニューも閉じる", async () => {
      const { doc, win, api } = fakePip();
      const { container } = render(
        <WatchPlayer {...baseProps({ documentPictureInPicture: api })} />,
      );
      fireEvent.click(screen.getByRole("button", { name: t("watch.player.pip") }));
      await screen.findByText(t("watch.player.pipActive"));

      const trigger = doc.body.querySelector(
        `[aria-label="${t("watch.settings.label")}"]`,
      ) as HTMLElement;
      act(() => trigger.click());
      expect(trigger.getAttribute("aria-expanded")).toBe("true");

      act(() => {
        win.dispatchEvent(new Event("pagehide"));
      });
      const back = container.querySelector(
        `[aria-label="${t("watch.settings.label")}"]`,
      ) as HTMLElement;
      expect(back.getAttribute("aria-expanded")).toBe("false");
    });
  });
});
