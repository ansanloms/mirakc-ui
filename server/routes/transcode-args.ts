import {
  audioBitrate,
  buildHwDeviceArgs,
  buildVideoEncoderArgs,
  buildVideoFilter,
  qualitySettings,
  type EncoderName,
} from "../lib/encoder.ts";
import type { Quality } from "../lib/quality.ts";

/** tsreadex の引数。ARIB 字幕周りを整形しつつストリームを安定化する。 */
const TSREADEX_ARGS = ["-n", "-1", "-a", "13", "-b", "5", "-c", "5", "-u", "1", "-d", "13", "-"];

/** ライブ視聴の ffmpeg (映像を H.264、音声を AAC にトランスコード) と tsreadex の引数。 */
export function buildTranscodeArgs(input: {
  encoder: EncoderName;
  quality: Quality;
  audioTrackIndex: number;
}): { ffmpeg: string[]; tsreadex: string[] } {
  const { encoder, quality, audioTrackIndex } = input;
  const { scale, bitrate } = qualitySettings[quality];
  const vf = buildVideoFilter(encoder, scale);
  return {
    ffmpeg: [
      ...buildHwDeviceArgs(encoder),
      "-fflags",
      "nobuffer",
      "-analyzeduration",
      "0",
      // 入力解析を 500KB で打ち切り、最初の出力までの時間を縮める。
      "-probesize",
      "500000",
      "-i",
      "pipe:0",
      "-map",
      "0:v:0",
      "-map",
      `0:a:${audioTrackIndex}?`,
      "-map",
      "0:d?",
      // EPG (PID 0x12) を出力に含めると最初の映像が約 10 秒遅れる。字幕と ID3 は残す。
      "-map",
      "-0:#0x12",
      "-ignore_unknown",
      "-max_delay",
      "250000",
      // 字幕の無いサービスでは tsreadex のダミー ID3 が 5 秒に 1 回しか来ず、
      // muxer がそれを待って出力が約 5 秒ごとの塊になる。待つ上限を 0.5 秒に抑える。
      "-max_interleave_delta",
      "500000",
      "-vf",
      vf,
      ...buildVideoEncoderArgs(encoder, bitrate),
      "-c:a",
      "aac",
      "-b:a",
      audioBitrate,
      "-c:d",
      "copy",
      "-f",
      "mpegts",
      "pipe:1",
    ],
    tsreadex: [...TSREADEX_ARGS],
  };
}
