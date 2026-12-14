import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { test } from "node:test";
import {
  audioBitrate,
  bitrateToBps,
  buildHwDeviceArgs,
  buildVideoEncoderArgs,
  buildVideoFilter,
  encoderOrder,
  isKnownEncoder,
  qualitySettings,
  waitForProbe,
  resolveEncoderCandidates,
} from "./encoder.ts";
import { qualities } from "./quality.ts";

test("buildVideoEncoderArgs: libx264 は低遅延プリセットを含む", () => {
  const args = buildVideoEncoderArgs("libx264", "2000k");
  assert.deepStrictEqual(args.includes("libx264"), true);
  // -preset ultrafast / -tune zerolatency が CPU エンコードの低遅延の肝。
  assert.deepStrictEqual(args[args.indexOf("-preset") + 1], "ultrafast");
  assert.deepStrictEqual(args[args.indexOf("-tune") + 1], "zerolatency");
  assert.deepStrictEqual(args[args.indexOf("-b:v") + 1], "2000k");
});

test("buildVideoEncoderArgs: h264_v4l2m2m は HW 向けの最小引数", () => {
  const args = buildVideoEncoderArgs("h264_v4l2m2m", "3500k");
  assert.deepStrictEqual(args.includes("h264_v4l2m2m"), true);
  // ソフトウェア専用の preset/tune は付けない。
  assert.deepStrictEqual(args.includes("-preset"), false);
  assert.deepStrictEqual(args.includes("-tune"), false);
  assert.deepStrictEqual(args[args.indexOf("-b:v") + 1], "3500k");
});

test("buildVideoEncoderArgs: h264_vaapi は B フレームを切り preset/tune を付けない", () => {
  const args = buildVideoEncoderArgs("h264_vaapi", "3500k");
  assert.deepStrictEqual(args.includes("h264_vaapi"), true);
  assert.deepStrictEqual(args[args.indexOf("-b:v") + 1], "3500k");
  // h264_vaapi の既定は bf=2。低遅延のため B フレームを切る。
  assert.deepStrictEqual(args[args.indexOf("-bf") + 1], "0");
  assert.deepStrictEqual(args.includes("-preset"), false);
  assert.deepStrictEqual(args.includes("-tune"), false);
});

test("buildHwDeviceArgs: h264_vaapi だけがデバイスを指定する", () => {
  assert.deepStrictEqual(buildHwDeviceArgs("h264_vaapi"), ["-vaapi_device", "/dev/dri/renderD128"]);
  assert.deepStrictEqual(buildHwDeviceArgs("libx264"), []);
  assert.deepStrictEqual(buildHwDeviceArgs("h264_v4l2m2m"), []);
});

test("buildVideoFilter: エンコーダごとのフィルタ列", () => {
  const scale = "-2:'min(ih,720)'";
  const base = `yadif=mode=0:parity=-1:deint=1,scale=${scale}`;
  assert.deepStrictEqual(buildVideoFilter("libx264", scale), base);
  assert.deepStrictEqual(buildVideoFilter("h264_v4l2m2m", scale), `${base},format=yuv420p`);
  assert.deepStrictEqual(buildVideoFilter("h264_vaapi", scale), `${base},format=nv12,hwupload`);
});

test("resolveEncoderCandidates: 未設定・空文字・未知の値は自動検出の順序", () => {
  const auto = ["h264_vaapi", "h264_v4l2m2m", "libx264"];
  assert.deepStrictEqual(resolveEncoderCandidates(undefined), auto);
  assert.deepStrictEqual(resolveEncoderCandidates(""), auto);
  assert.deepStrictEqual(resolveEncoderCandidates("nvenc"), auto);
});

test("resolveEncoderCandidates: 既知の値はそれ 1 つだけ", () => {
  assert.deepStrictEqual(resolveEncoderCandidates("h264_vaapi"), ["h264_vaapi"]);
  assert.deepStrictEqual(resolveEncoderCandidates("h264_v4l2m2m"), ["h264_v4l2m2m"]);
  assert.deepStrictEqual(resolveEncoderCandidates("libx264"), ["libx264"]);
});

test("resolveEncoderCandidates: 大文字・前後の空白を正規化して比較する", () => {
  assert.deepStrictEqual(resolveEncoderCandidates("H264_VAAPI"), ["h264_vaapi"]);
  assert.deepStrictEqual(resolveEncoderCandidates(" h264_vaapi "), ["h264_vaapi"]);
  assert.deepStrictEqual(resolveEncoderCandidates("LibX264"), ["libx264"]);
});

test("resolveEncoderCandidates: 空白のみは未設定と同じ", () => {
  assert.deepStrictEqual(resolveEncoderCandidates("   "), [
    "h264_vaapi",
    "h264_v4l2m2m",
    "libx264",
  ]);
});

test("isKnownEncoder: 正規化後に既知のエンコーダ名か判定する", () => {
  assert.deepStrictEqual(isKnownEncoder("libx264"), true);
  assert.deepStrictEqual(isKnownEncoder(" H264_VAAPI "), true);
  assert.deepStrictEqual(isKnownEncoder("nvenc"), false);
  assert.deepStrictEqual(isKnownEncoder("   "), false);
});

test("encoderOrder: 自動検出の順序は h264_vaapi → h264_v4l2m2m → libx264 で重複が無い", () => {
  assert.deepStrictEqual([...encoderOrder], ["h264_vaapi", "h264_v4l2m2m", "libx264"]);
  assert.deepStrictEqual(new Set(encoderOrder).size, encoderOrder.length);
});

test("qualitySettings: 各画質に scale と bitrate が定義されている", () => {
  for (const q of qualities) {
    assert.deepStrictEqual(typeof qualitySettings[q].scale, "string");
    assert.deepStrictEqual(typeof qualitySettings[q].bitrate, "string");
  }
});

test("qualitySettings: scale はプリセットを高さの上限にし、それ未満のソースを拡大しない", () => {
  assert.deepStrictEqual(qualitySettings["480p"].scale, "-2:'min(ih,480)'");
  assert.deepStrictEqual(qualitySettings["720p"].scale, "-2:'min(ih,720)'");
  assert.deepStrictEqual(qualitySettings["1080p"].scale, "-2:'min(ih,1080)'");
});

test("bitrateToBps: 全画質と音声のビットレートが正の整数になり、解釈できない値は投げる", () => {
  for (const q of qualities) {
    const bps = bitrateToBps(qualitySettings[q].bitrate);
    assert.ok(Number.isSafeInteger(bps) && bps > 0);
  }
  assert.deepStrictEqual(bitrateToBps(audioBitrate), 192_000);
  assert.deepStrictEqual(bitrateToBps("2M"), 2_000_000);
  assert.deepStrictEqual(bitrateToBps("128000"), 128_000);
  for (const bad of ["", "k", "0k", "1.5M", "-1k", "abc"]) {
    assert.throws(() => bitrateToBps(bad), /invalid bitrate/);
  }
});

const TIMEOUT_MS = 500;
const GRACE_MS = 500;

// 子がすぐ終わることを確かめるテスト用。終われば即座に返るので、遅いホストでも
// 起動待ちでタイムアウトしないよう長くとる。
const LONG_TIMEOUT_MS = 10_000;

function nodeChild(script: string, stdin: "ignore" | "pipe" = "ignore"): ChildProcess {
  return spawn(process.execPath, ["-e", script], { stdio: [stdin, "pipe", "ignore"] });
}

/** `child.kill` の呼び出しで送られたシグナルを記録する。 */
function recordKills(child: ChildProcess): unknown[] {
  const kills: unknown[] = [];
  const origKill = child.kill.bind(child);
  child.kill = (signal?: NodeJS.Signals | number) => {
    kills.push(signal);
    return origKill(signal);
  };
  return kills;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 子プロセスが準備完了 (stdout に `ready`) を出すのを待つ。 */
async function waitReady(child: ChildProcess): Promise<void> {
  await once(child.stdout!, "data");
}

async function exitOf(child: ChildProcess): Promise<NodeJS.Signals | null> {
  if (child.exitCode !== null || child.signalCode !== null) {
    return child.signalCode;
  }
  const [, signal] = await once(child, "exit");
  return signal;
}

test("waitForProbe: 終了コード 0 なら true", async () => {
  const child = nodeChild("process.exit(0)");
  assert.equal(await waitForProbe(child, LONG_TIMEOUT_MS, GRACE_MS), true);
  await exitOf(child);
});

test("waitForProbe: 0 以外の終了コードは false", async () => {
  const child = nodeChild("process.exit(3)");
  assert.equal(await waitForProbe(child, LONG_TIMEOUT_MS, GRACE_MS), false);
  await exitOf(child);
});

test("waitForProbe: 存在しないコマンドは false", async () => {
  const child = spawn("mirakc-ui-no-such-command", [], { stdio: "ignore" });
  assert.equal(await waitForProbe(child, LONG_TIMEOUT_MS, GRACE_MS), false);
});

test("waitForProbe: タイムアウトで false を返し、SIGTERM で終わる子は SIGKILL へ昇格しない", async () => {
  const child = nodeChild('console.log("ready"); setInterval(() => {}, 1000)');
  await waitReady(child);
  const kills = recordKills(child);
  assert.equal(await waitForProbe(child, TIMEOUT_MS, GRACE_MS), false);
  assert.equal(await exitOf(child), "SIGTERM");
  // 猶予を過ぎても SIGKILL は送られない。
  await sleep(GRACE_MS + 500);
  assert.deepEqual(kills, ["SIGTERM"]);
});

test("waitForProbe: SIGTERM を無視する子はタイムアウトで false を返し、猶予後に SIGKILL される", async () => {
  const child = nodeChild(
    'process.on("SIGTERM", () => {}); console.log("ready"); setInterval(() => {}, 1000)',
  );
  await waitReady(child);
  assert.equal(await waitForProbe(child, TIMEOUT_MS, GRACE_MS), false);
  // false は SIGKILL を待たずに返る。
  assert.equal(child.signalCode, null);
  assert.equal(await exitOf(child), "SIGKILL");
});

test("waitForProbe: タイムアウト前に終わった子には kill を送らない", async () => {
  // 起動時間に依存しないよう、準備完了の合図の後、stdin を閉じるまで子を生かす。
  const child = nodeChild(
    'console.log("ready"); process.stdin.resume(); process.stdin.on("end", () => process.exit(0))',
    "pipe",
  );
  await waitReady(child);
  const kills = recordKills(child);
  const result = waitForProbe(child, TIMEOUT_MS, GRACE_MS);
  child.stdin!.end();
  assert.equal(await result, true);
  await exitOf(child);
  await sleep(TIMEOUT_MS + GRACE_MS + 500);
  assert.deepEqual(kills, []);
});
