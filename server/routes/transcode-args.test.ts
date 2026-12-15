import assert from "node:assert/strict";
import { test } from "node:test";
import type { EncoderName } from "../lib/encoder.ts";
import type { Quality } from "../lib/quality.ts";
import { buildTranscodeArgs } from "./transcode-args.ts";

// 期待値は、切り出す前の handler が spawn に渡した引数を空白で連結したもの (要素に空白は無い)。
const TSREADEX = "-n -1 -a 13 -b 5 -c 5 -u 1 -d 13 -";

const cases: {
  encoder: EncoderName;
  quality: Quality;
  audioTrackIndex: number;
  ffmpeg: string;
}[] = [
  {
    encoder: "h264_vaapi",
    quality: "480p",
    audioTrackIndex: 0,
    ffmpeg:
      "-vaapi_device /dev/dri/renderD128 -fflags nobuffer -analyzeduration 0 -probesize 500000 -i pipe:0 -map 0:v:0 -map 0:a:0? -map 0:d? -map -0:#0x12 -ignore_unknown -max_delay 250000 -max_interleave_delta 500000 -vf yadif=mode=0:parity=-1:deint=1,scale=-2:'min(ih,480)',format=nv12,hwupload -c:v h264_vaapi -b:v 1000k -g 15 -bf 0 -c:a aac -b:a 192k -c:d copy -f mpegts pipe:1",
  },
  {
    encoder: "h264_vaapi",
    quality: "1080p",
    audioTrackIndex: 1,
    ffmpeg:
      "-vaapi_device /dev/dri/renderD128 -fflags nobuffer -analyzeduration 0 -probesize 500000 -i pipe:0 -map 0:v:0 -map 0:a:1? -map 0:d? -map -0:#0x12 -ignore_unknown -max_delay 250000 -max_interleave_delta 500000 -vf yadif=mode=0:parity=-1:deint=1,scale=-2:'min(ih,1080)',format=nv12,hwupload -c:v h264_vaapi -b:v 3500k -g 15 -bf 0 -c:a aac -b:a 192k -c:d copy -f mpegts pipe:1",
  },
  {
    encoder: "h264_v4l2m2m",
    quality: "720p",
    audioTrackIndex: 0,
    ffmpeg:
      "-fflags nobuffer -analyzeduration 0 -probesize 500000 -i pipe:0 -map 0:v:0 -map 0:a:0? -map 0:d? -map -0:#0x12 -ignore_unknown -max_delay 250000 -max_interleave_delta 500000 -vf yadif=mode=0:parity=-1:deint=1,scale=-2:'min(ih,720)',format=yuv420p -c:v h264_v4l2m2m -b:v 2000k -g 15 -c:a aac -b:a 192k -c:d copy -f mpegts pipe:1",
  },
  {
    encoder: "h264_v4l2m2m",
    quality: "480p",
    audioTrackIndex: 1,
    ffmpeg:
      "-fflags nobuffer -analyzeduration 0 -probesize 500000 -i pipe:0 -map 0:v:0 -map 0:a:1? -map 0:d? -map -0:#0x12 -ignore_unknown -max_delay 250000 -max_interleave_delta 500000 -vf yadif=mode=0:parity=-1:deint=1,scale=-2:'min(ih,480)',format=yuv420p -c:v h264_v4l2m2m -b:v 1000k -g 15 -c:a aac -b:a 192k -c:d copy -f mpegts pipe:1",
  },
  {
    encoder: "libx264",
    quality: "1080p",
    audioTrackIndex: 0,
    ffmpeg:
      "-fflags nobuffer -analyzeduration 0 -probesize 500000 -i pipe:0 -map 0:v:0 -map 0:a:0? -map 0:d? -map -0:#0x12 -ignore_unknown -max_delay 250000 -max_interleave_delta 500000 -vf yadif=mode=0:parity=-1:deint=1,scale=-2:'min(ih,1080)' -c:v libx264 -preset ultrafast -tune zerolatency -b:v 3500k -g 15 -sc_threshold 0 -c:a aac -b:a 192k -c:d copy -f mpegts pipe:1",
  },
  {
    encoder: "libx264",
    quality: "720p",
    audioTrackIndex: 2,
    ffmpeg:
      "-fflags nobuffer -analyzeduration 0 -probesize 500000 -i pipe:0 -map 0:v:0 -map 0:a:2? -map 0:d? -map -0:#0x12 -ignore_unknown -max_delay 250000 -max_interleave_delta 500000 -vf yadif=mode=0:parity=-1:deint=1,scale=-2:'min(ih,720)' -c:v libx264 -preset ultrafast -tune zerolatency -b:v 2000k -g 15 -sc_threshold 0 -c:a aac -b:a 192k -c:d copy -f mpegts pipe:1",
  },
];

for (const { encoder, quality, audioTrackIndex, ffmpeg } of cases) {
  test(`buildTranscodeArgs: ${encoder} ${quality} audioTrack=${audioTrackIndex}`, () => {
    const args = buildTranscodeArgs({ encoder, quality, audioTrackIndex });
    assert.equal(args.ffmpeg.join(" "), ffmpeg);
    assert.equal(args.tsreadex.join(" "), TSREADEX);
  });
}
