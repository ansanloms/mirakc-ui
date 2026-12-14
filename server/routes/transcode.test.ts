import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { qualities } from "../lib/quality.ts";
import {
  createTranscodeRoutes,
  responseBodyHighWaterMark,
  spawnPiped,
  type PipedProcess,
  type TranscodeRouteDeps,
} from "./transcode.ts";

type FakeProcess = PipedProcess & {
  command: string;
  args: string[];
  kills: NodeJS.Signals[];
  exit(): void;
};

function fakeProcessOf(
  command: string,
  args: string[] = [],
  stdout: ReadableStream<Uint8Array> = new ReadableStream<Uint8Array>(),
): FakeProcess {
  let exit!: () => void;
  const status = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => {
    exit = () => resolve({ code: 0, signal: null });
  });
  const kills: NodeJS.Signals[] = [];
  return {
    command,
    args,
    stdin: new WritableStream<Uint8Array>(),
    stdout,
    stderr: new ReadableStream<Uint8Array>(),
    status,
    kills,
    exit,
    kill(signal) {
      kills.push(signal);
    },
  };
}

/** 呼び出しを記録する deps を作る。fetchFn の指定が無ければ 500 を返す。指定した fetchFn の呼び出しも記録する。sleep の既定は、待ち時間を記録して即 resolve する。 */
function depsOf(overrides: Partial<TranscodeRouteDeps> = {}) {
  const fetchCalls: string[] = [];
  const fetchSignals: (AbortSignal | null | undefined)[] = [];
  const spawned: FakeProcess[] = [];
  const sleeps: number[] = [];
  const innerFetch: typeof fetch =
    overrides.fetchFn ?? (() => Promise.resolve(new Response("unexpected", { status: 500 })));
  const deps: TranscodeRouteDeps = {
    mirakcApiUrl: "http://mirakc.invalid/api",
    detectVideoEncoder: () => Promise.resolve("libx264"),
    spawnPiped: (command, args) => {
      const child = fakeProcessOf(command, args);
      spawned.push(child);
      return child;
    },
    sleep: (ms) => {
      sleeps.push(ms);
      return Promise.resolve();
    },
    ...overrides,
    fetchFn: ((input: RequestInfo | URL, init?: RequestInit) => {
      fetchCalls.push(String(input));
      fetchSignals.push(init?.signal);
      return innerFetch(input, init);
    }) as typeof fetch,
  };
  return { deps, fetchCalls, fetchSignals, spawned, sleeps };
}

/** 呼び出しごとに、指定した status で新しい body を持つ応答を返す fetch。body の cancel を数える。 */
function statusFetch(statuses: number[]) {
  const state = { cancels: 0 };
  let i = 0;
  const fetchFn = (() => {
    const status = statuses[Math.min(i++, statuses.length - 1)];
    const body = new ReadableStream<Uint8Array>({
      cancel() {
        state.cancels++;
      },
    });
    return Promise.resolve(new Response(body, { status }));
  }) as typeof fetch;
  return { state, fetchFn };
}

test("MIRAKC_URL 未設定なら 503 を text/plain で返す", async () => {
  const { deps, fetchCalls } = depsOf({ mirakcApiUrl: undefined });
  const res = await createTranscodeRoutes(deps).request("/services/3273601024");
  assert.equal(res.status, 503);
  assert.match(res.headers.get("Content-Type") ?? "", /^text\/plain/);
  assert.equal(await res.text(), "MIRAKC_URL is not set");
  assert.deepEqual(fetchCalls, []);
});

for (const id of ["abc", "..%2Fchannels%2FGR%2F27", "1.5", "Infinity", "9007199254740993"]) {
  test(`不正な id (${id}) は 400 を text/plain で返し、上流へ fetch しない`, async () => {
    const { deps, fetchCalls } = depsOf();
    const res = await createTranscodeRoutes(deps).request(`/services/${id}`);
    assert.equal(res.status, 400);
    assert.match(res.headers.get("Content-Type") ?? "", /^text\/plain/);
    assert.equal(await res.text(), "invalid service id");
    assert.deepEqual(fetchCalls, []);
  });
}

test("MIRAKC_URL 未設定と不正な id が重なるときは 503 を返す", async () => {
  const { deps } = depsOf({ mirakcApiUrl: undefined });
  const res = await createTranscodeRoutes(deps).request("/services/abc");
  assert.equal(res.status, 503);
});

test("エンコーダが無ければ 503 を返し、上流へ fetch しない", async () => {
  const { deps, fetchCalls, spawned } = depsOf({ detectVideoEncoder: () => Promise.resolve(null) });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 503);
  assert.equal(await res.text(), "No usable H.264 encoder found");
  assert.deepEqual(fetchCalls, []);
  assert.equal(spawned.length, 0);
});

test("上流への fetch が失敗したら 502 を text/plain で返し、子プロセスを起動しない", async () => {
  const { deps, spawned } = depsOf({
    fetchFn: (() => Promise.reject(new TypeError("fetch failed"))) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 502);
  assert.match(res.headers.get("Content-Type") ?? "", /^text\/plain/);
  assert.equal(await res.text(), "Failed to fetch stream from mirakc");
  assert.equal(spawned.length, 0);
});

test("mirakc の 404 は 404 のまま返し、上流の body を cancel して子プロセスを起動しない", async () => {
  const { state, fetchFn } = statusFetch([404]);
  const { deps, fetchCalls, spawned } = depsOf({ fetchFn });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 404);
  await res.body?.cancel();
  assert.equal(state.cancels, fetchCalls.length);
  assert.equal(spawned.length, 0);
});

test("上流が 404 を 2 回返したあと 200 なら、再試行して配信を始め、先の応答の body を cancel する", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const ac = new AbortController();
  const { state, fetchFn } = statusFetch([404, 404, 200]);
  const { deps, fetchCalls, spawned, sleeps } = depsOf({ fetchFn });
  const res = await createTranscodeRoutes(deps).request("/services/1024", { signal: ac.signal });
  assert.equal(res.status, 200);
  assert.equal(fetchCalls.length, 3);
  assert.equal(state.cancels, 2);
  assert.deepEqual(sleeps, [100, 150]);
  assert.equal(spawned.length, 2);
  ac.abort();
  t.mock.timers.tick(3000);
  await res.body?.cancel().catch(() => {});
});

test("上流が常に 404 なら、待ち時間の和が 3000ms 以内で再試行し、最後は 404 を返す", async () => {
  const { state, fetchFn } = statusFetch([404]);
  const { deps, fetchCalls, spawned, sleeps } = depsOf({ fetchFn });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 404);
  assert.deepEqual(sleeps.slice(0, 6), [100, 150, 225, 337.5, 500, 500]);
  assert.ok(
    sleeps.slice(4).every((ms) => ms === 500),
    "500ms で頭打ちになっていない",
  );
  const total = sleeps.reduce((a, b) => a + b, 0);
  assert.ok(total <= 3000, `待ち時間の和 ${total}`);
  assert.ok(total + 500 > 3000, `まだ待てる状態で打ち切っている (和 ${total})`);
  assert.equal(fetchCalls.length, sleeps.length + 1);
  // 再試行した応答も最終応答も cancel される。
  assert.equal(state.cancels, fetchCalls.length);
  assert.equal(spawned.length, 0);
});

test("上流が常に 503 なら、再試行したうえで 502 を返す", async () => {
  const { fetchFn } = statusFetch([503]);
  const { deps, fetchCalls, sleeps } = depsOf({ fetchFn });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 502);
  assert.equal(await res.text(), "mirakc responded with 503");
  assert.ok(sleeps.length > 0);
  assert.equal(fetchCalls.length, sleeps.length + 1);
});

for (const status of [400, 500]) {
  test(`上流が ${status} なら再試行しない`, async () => {
    const { fetchFn } = statusFetch([status]);
    const { deps, fetchCalls, sleeps } = depsOf({ fetchFn });
    const res = await createTranscodeRoutes(deps).request("/services/1024");
    assert.equal(res.status, 502);
    assert.equal(fetchCalls.length, 1);
    assert.deepEqual(sleeps, []);
  });
}

test("上流への fetch が例外なら再試行しない", async () => {
  const { deps, fetchCalls, sleeps } = depsOf({
    fetchFn: (() => Promise.reject(new TypeError("fetch failed"))) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 502);
  assert.equal(fetchCalls.length, 1);
  assert.deepEqual(sleeps, []);
});

test("再試行の待ちの間に client が切断したら 499 を返し、子プロセスを起動しない", async () => {
  const ac = new AbortController();
  const { fetchFn } = statusFetch([404]);
  const { deps, fetchCalls, spawned } = depsOf({
    fetchFn,
    sleep: (_ms, signal) => {
      ac.abort();
      return Promise.reject(signal.reason);
    },
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024", { signal: ac.signal });
  assert.equal(res.status, 499);
  assert.equal(fetchCalls.length, 1);
  assert.equal(spawned.length, 0);
});

test("fetch の解決前に client が切断したら、子プロセスを起動しない", async () => {
  const ac = new AbortController();
  let receivedSignal: AbortSignal | null | undefined;
  const { deps, spawned } = depsOf({
    fetchFn: ((_input: RequestInfo | URL, init?: RequestInit) => {
      receivedSignal = init?.signal;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        // 切断は fetch が始まってから起こす。
        queueMicrotask(() => ac.abort());
      });
    }) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024", { signal: ac.signal });
  assert.equal(res.status, 499);
  assert.ok(receivedSignal, "fetchFn に signal が渡っていない");
  assert.equal(receivedSignal.aborted, true);
  assert.equal(spawned.length, 0);
});

test("fetch が解決した時点で client が切断済みなら、body を cancel して子プロセスを起動しない", async () => {
  const ac = new AbortController();
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    cancel() {
      cancelled = true;
    },
  });
  const { deps, spawned } = depsOf({
    // signal を無視して解決する fetch。切断は解決と同時に起きる。
    fetchFn: (() => {
      ac.abort();
      return Promise.resolve(new Response(body, { status: 200 }));
    }) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024", { signal: ac.signal });
  assert.equal(res.status, 499);
  assert.equal(cancelled, true);
  assert.equal(spawned.length, 0);
});

test("正常系: tsreadex と ffmpeg を起動し、client の切断で両方に SIGTERM を送る", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const ac = new AbortController();
  const { deps, fetchCalls, fetchSignals, spawned } = depsOf({
    fetchFn: (() =>
      Promise.resolve(
        new Response(new ReadableStream<Uint8Array>(), { status: 200 }),
      )) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024", { signal: ac.signal });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "video/mp2t");
  assert.deepEqual(fetchCalls, ["http://mirakc.invalid/api/services/1024/stream?decode=1"]);
  assert.equal(fetchSignals[0]?.aborted, false);
  assert.deepEqual(
    spawned.map((p) => p.command),
    ["ffmpeg", "tsreadex"],
  );

  const ffmpegArgs = spawned[0].args;
  const probesize = ffmpegArgs.indexOf("-probesize");
  assert.notEqual(probesize, -1);
  assert.equal(ffmpegArgs[probesize + 1], "500000");
  assert.ok(probesize < ffmpegArgs.indexOf("-i"), "-probesize が -i より後ろにある");
  const interleaveDelta = ffmpegArgs.indexOf("-max_interleave_delta");
  assert.notEqual(interleaveDelta, -1);
  assert.equal(ffmpegArgs[interleaveDelta + 1], "500000");
  assert.ok(interleaveDelta > ffmpegArgs.indexOf("-i"), "-max_interleave_delta が -i より前にある");
  const pairAt = (flag: string, value: string) =>
    ffmpegArgs.findIndex((a, i) => a === flag && ffmpegArgs[i + 1] === value);
  const mapData = pairAt("-map", "0:d?");
  const mapNoEpg = pairAt("-map", "-0:#0x12");
  assert.notEqual(mapData, -1);
  assert.ok(mapNoEpg > mapData, "-map -0:#0x12 が -map 0:d? より前にある");

  ac.abort();
  assert.equal(fetchSignals[0]?.aborted, true);
  for (const p of spawned) {
    assert.deepEqual(p.kills, ["SIGTERM"]);
  }
  // 3 秒後の SIGKILL は実時間で待たず、タイマーを進めて確かめる。
  t.mock.timers.tick(3000);
  for (const p of spawned) {
    assert.deepEqual(p.kills, ["SIGTERM", "SIGKILL"]);
  }
  await res.body?.cancel().catch(() => {});
});

test("raw=1 なら tsreadex を起動しない", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const ac = new AbortController();
  const { deps, spawned } = depsOf({
    fetchFn: (() =>
      Promise.resolve(
        new Response(new ReadableStream<Uint8Array>(), { status: 200 }),
      )) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024?raw=1", {
    signal: ac.signal,
  });
  assert.equal(res.status, 200);
  assert.deepEqual(
    spawned.map((p) => p.command),
    ["ffmpeg"],
  );
  ac.abort();
  t.mock.timers.tick(3000);
  await res.body?.cancel().catch(() => {});
});

test("不正な MIRAKC_URL なら 502 を text/plain で返し、fetch も子プロセスの起動もしない", async () => {
  const { deps, fetchCalls, spawned } = depsOf({ mirakcApiUrl: "not a url" });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 502);
  assert.match(res.headers.get("Content-Type") ?? "", /^text\/plain/);
  assert.equal(await res.text(), "Failed to fetch stream from mirakc");
  assert.deepEqual(fetchCalls, []);
  assert.equal(spawned.length, 0);
});

test("上流が 500 のときは 502 を text/plain で返す", async () => {
  const { deps } = depsOf({
    fetchFn: (() => Promise.resolve(new Response("nope", { status: 500 }))) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 502);
  assert.equal(res.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.equal(await res.text(), "mirakc responded with 500");
});

for (const status of [400, 503]) {
  test(`上流が ${status} なら 502 を返し、body に元の status を入れて、子プロセスを起動しない`, async () => {
    const { state, fetchFn } = statusFetch([status]);
    const { deps, fetchCalls, spawned } = depsOf({ fetchFn });
    const res = await createTranscodeRoutes(deps).request("/services/1024");
    assert.equal(res.status, 502);
    assert.match(res.headers.get("Content-Type") ?? "", /^text\/plain/);
    assert.equal(await res.text(), `mirakc responded with ${status}`);
    assert.equal(state.cancels, fetchCalls.length);
    assert.equal(spawned.length, 0);
  });
}

test("HEAD は 200 と GET と同じ Content-Type を返し、上流へ fetch せず子プロセスも起動しない", async () => {
  const { deps, fetchCalls, spawned } = depsOf();
  const app = createTranscodeRoutes(deps);
  const res = await app.request("/services/1024", { method: "HEAD" });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "video/mp2t");
  assert.equal(res.headers.get("Cache-Control"), "no-cache");
  assert.deepEqual(fetchCalls, []);
  assert.equal(spawned.length, 0);
});

test("MIRAKC_URL 未設定の HEAD は 503、不正な id の HEAD は 400 を返す", async () => {
  const unset = depsOf({ mirakcApiUrl: undefined });
  const res503 = await createTranscodeRoutes(unset.deps).request("/services/1024", {
    method: "HEAD",
  });
  assert.equal(res503.status, 503);
  const { deps } = depsOf();
  const res400 = await createTranscodeRoutes(deps).request("/services/abc", { method: "HEAD" });
  assert.equal(res400.status, 400);
});

test("不正な MIRAKC_URL の HEAD は 502 を返し、fetch も子プロセスの起動もしない", async () => {
  const { deps, fetchCalls, spawned } = depsOf({ mirakcApiUrl: "not a url" });
  const res = await createTranscodeRoutes(deps).request("/services/1024", { method: "HEAD" });
  assert.equal(res.status, 502);
  assert.deepEqual(fetchCalls, []);
  assert.equal(spawned.length, 0);
});

test("上流が 503 ならログに元の status が出る", async (t) => {
  const errors = t.mock.method(console, "error", () => {});
  const { deps } = depsOf({
    fetchFn: (() => Promise.resolve(new Response("x", { status: 503 }))) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 502);
  const logged = errors.mock.calls.map((c) => c.arguments.join(" "));
  assert.ok(
    logged.includes("[transcode] serviceId=1024 upstream status=503"),
    `ログに status が無い: ${logged.join(" | ")}`,
  );
});

test("上流が OK でも body が無ければ 502 を text/plain で返し、子プロセスを起動しない", async () => {
  const { deps, spawned } = depsOf({
    fetchFn: (() => Promise.resolve(new Response(null, { status: 200 }))) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 502);
  assert.match(res.headers.get("Content-Type") ?? "", /^text\/plain/);
  assert.equal(await res.text(), "Failed to fetch stream from mirakc");
  assert.equal(spawned.length, 0);
});

/** ffmpeg の -map 引数のうち音声トラックのもの。 */
function audioMapOf(args: string[]): string | undefined {
  return args.find((a) => a.startsWith("0:a:"));
}

for (const [param, expected] of [
  ["2", "0:a:2?"],
  ["1e21", "0:a:0?"],
  ["9007199254740993", "0:a:0?"],
  ["1.5", "0:a:0?"],
  ["-3", "0:a:0?"],
  ["", "0:a:0?"],
  ["0x2", "0:a:0?"],
  ["2e0", "0:a:0?"],
  ["%202%20", "0:a:0?"],
  ["%2B2", "0:a:0?"],
  ["02", "0:a:2?"],
] as const) {
  test(`audioTrack=${param} は ffmpeg に ${expected} を渡す`, async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const ac = new AbortController();
    const { deps, spawned } = depsOf({
      fetchFn: (() =>
        Promise.resolve(
          new Response(new ReadableStream<Uint8Array>(), { status: 200 }),
        )) as typeof fetch,
    });
    const res = await createTranscodeRoutes(deps).request(
      `/services/1024?raw=1&audioTrack=${param}`,
      { signal: ac.signal },
    );
    assert.equal(res.status, 200);
    assert.equal(audioMapOf(spawned[0].args), expected);
    ac.abort();
    t.mock.timers.tick(3000);
    await res.body?.cancel().catch(() => {});
  });
}

/** チャンクを 1 つずつ作る偽の ffmpeg stdout。pull の回数と出したバイト数を数える。 */
function countingStdout(total: number, chunkSize = 1) {
  const state = { pulls: 0, bytes: 0, cancelled: false };
  const stdout = new ReadableStream<Uint8Array>({
    async pull(controller) {
      state.pulls++;
      // 同期で回り続けるとタイマーを含む他のタスクが進まないので、1 回ごとに譲る。
      await new Promise((resolve) => setImmediate(resolve));
      if (state.pulls > total) {
        controller.close();
        return;
      }
      state.bytes += chunkSize;
      controller.enqueue(new Uint8Array(chunkSize).fill(state.pulls % 256));
    },
    cancel() {
      state.cancelled = true;
    },
  });
  return { state, stdout };
}

function depsWithStdout(stdout: ReadableStream<Uint8Array>) {
  const spawned: FakeProcess[] = [];
  const base = depsOf({
    fetchFn: (() =>
      Promise.resolve(
        new Response(new ReadableStream<Uint8Array>(), { status: 200 }),
      )) as typeof fetch,
  });
  const deps: TranscodeRouteDeps = {
    ...base.deps,
    spawnPiped: (command, args) => {
      const child = fakeProcessOf(command, args, command === "ffmpeg" ? stdout : undefined);
      spawned.push(child);
      return child;
    },
  };
  return { deps, spawned };
}

test("画質ごとの body のキューの上限は正の整数で、画質が低いほど小さい", () => {
  const limits = qualities.map((q) => responseBodyHighWaterMark(q));
  for (const limit of limits) {
    assert.ok(Number.isSafeInteger(limit) && limit > 0, `上限 ${limit}`);
  }
  assert.deepEqual(
    limits,
    [...limits].sort((x, y) => x - y),
  );
  // 480p: (映像 1000k + 音声 192k) / 8 * 4 秒。
  assert.equal(responseBodyHighWaterMark("480p"), 596_000);
  assert.equal(responseBodyHighWaterMark("720p"), 1_096_000);
  assert.equal(responseBodyHighWaterMark("1080p"), 1_846_000);
});

for (const quality of ["480p", "1080p"] as const) {
  test(
    `client が body を読まない間は、${quality} の上限を超えて ffmpeg の stdout を読み進めない`,
    { timeout: 10_000 },
    async (t) => {
      t.mock.timers.enable({ apis: ["setTimeout"] });
      const chunkSize = 64 * 1024;
      const limit = responseBodyHighWaterMark(quality);
      const { state, stdout } = countingStdout(10_000, chunkSize);
      const { deps } = depsWithStdout(stdout);
      const res = await createTranscodeRoutes(deps).request(
        `/services/1024?raw=1&quality=${quality}`,
      );
      assert.equal(res.status, 200);
      // 上限まで読み進み、さらに読まれるなら止まらない長さだけ待つ。
      for (let i = 0; i < 500; i++) {
        await new Promise((resolve) => setImmediate(resolve));
      }
      // 上限の近くまでは読み進む (1 チャンクでは止まらない)。
      assert.ok(state.bytes >= limit, `読み出しが ${state.bytes} バイトで止まった (下限 ${limit})`);
      // 上限 + 余裕 (stdout の queue と読み出し中のチャンク) で止まる。
      assert.ok(
        state.bytes <= limit + 3 * chunkSize,
        `${quality}: ${state.bytes} バイト読み出された (上限 ${limit + 3 * chunkSize})`,
      );
      await res.body?.cancel();
    },
  );
}

test("body を読み切ると全チャンクが届き、stdout の終了で閉じる", { timeout: 10_000 }, async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { stdout } = countingStdout(20);
  const { deps } = depsWithStdout(stdout);
  const res = await createTranscodeRoutes(deps).request("/services/1024?raw=1");
  const body = new Uint8Array(await res.arrayBuffer());
  assert.deepEqual(
    [...body],
    Array.from({ length: 20 }, (_, i) => i + 1),
  );
});

test(
  "body の cancel で ffmpeg と tsreadex に SIGTERM を送り、ffmpeg の stdout を cancel する",
  { timeout: 10_000 },
  async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { state, stdout } = countingStdout(10_000);
    const { deps, spawned } = depsWithStdout(stdout);
    const res = await createTranscodeRoutes(deps).request("/services/1024");
    await res.body?.cancel();
    for (const p of spawned) {
      assert.deepEqual(p.kills, ["SIGTERM"]);
    }
    assert.equal(state.cancelled, true);
    t.mock.timers.tick(3000);
  },
);

test(
  "要求の signal の abort で、body の cancel を待たずに ffmpeg の stdout を cancel する",
  { timeout: 10_000 },
  async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const ac = new AbortController();
    const { state, stdout } = countingStdout(10_000);
    const { deps, spawned } = depsWithStdout(stdout);
    const res = await createTranscodeRoutes(deps).request("/services/1024", { signal: ac.signal });
    ac.abort();
    for (let i = 0; i < 5; i++) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    for (const p of spawned) {
      assert.deepEqual(p.kills, ["SIGTERM"]);
    }
    assert.equal(state.cancelled, true);
    // abort の後に body の cancel が続いても安全。
    await res.body?.cancel().catch(() => {});
    t.mock.timers.tick(3000);
  },
);

test(
  "子プロセスが終了しても ffmpeg の stdout は cancel せず、残りのチャンクを body から読める",
  { timeout: 10_000 },
  async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { state, stdout } = countingStdout(5);
    const { deps, spawned } = depsWithStdout(stdout);
    const res = await createTranscodeRoutes(deps).request("/services/1024?raw=1");
    spawned.find((p) => p.command === "ffmpeg")!.exit();
    for (let i = 0; i < 5; i++) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    assert.deepEqual(spawned[0]!.kills, ["SIGTERM"]);
    assert.equal(state.cancelled, false);
    assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], [1, 2, 3, 4, 5]);
    t.mock.timers.tick(3000);
  },
);

test(
  "ffmpeg の stdout が壊れたら body がエラーになり、lock を解放する",
  { timeout: 10_000 },
  async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const stdout = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.error(new Error("boom"));
      },
    });
    const { deps } = depsWithStdout(stdout);
    const res = await createTranscodeRoutes(deps).request("/services/1024?raw=1");
    await assert.rejects(res.arrayBuffer(), /boom/);
    assert.equal(stdout.locked, false);
  },
);

test(
  "ffmpeg の stdout が壊れたら ffmpeg と tsreadex に SIGTERM を送り、3 秒後に SIGKILL を送る",
  { timeout: 10_000 },
  async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const stdout = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.error(new Error("boom"));
      },
    });
    const { deps, spawned } = depsWithStdout(stdout);
    const res = await createTranscodeRoutes(deps).request("/services/1024");
    await assert.rejects(res.arrayBuffer(), /boom/);
    assert.equal(spawned.length, 2);
    for (const p of spawned) {
      assert.deepEqual(p.kills, ["SIGTERM"]);
    }
    t.mock.timers.tick(3000);
    for (const p of spawned) {
      assert.deepEqual(p.kills, ["SIGTERM", "SIGKILL"]);
    }
  },
);

test(
  "実プロセス: 背圧で write に止まった子も、body の cancel で stdout が閉じ、書き込みエラーで自分で終わる",
  { timeout: 30_000 },
  async (t) => {
    // SIGTERM を無視して stdout に書き続ける。ffmpeg が write() で止まったまま
    // SIGTERM で終わらない状況の再現で、終わるのは stdout が閉じて書き込みエラー
    // (EPIPE・ECONNRESET) を受けたときだけ。書けたバイト数は progress ファイルに残す。
    const quality = "480p";
    const dir = mkdtempSync(join(tmpdir(), "transcode-test-"));
    const progress = join(dir, "written");
    const tmp = join(dir, "written.tmp");
    // progress は一時ファイルに書いて rename で置き換える (読む側が空や途中の値を見ない)。
    // 捕まえるのは stdout への書き込みエラーだけで、それ以外は投げる。
    const script = `
      const fs = require("node:fs");
      process.on("SIGTERM", () => {});
      const buf = Buffer.alloc(65536);
      let written = 0;
      for (;;) {
        try {
          fs.writeSync(1, buf);
        } catch (e) {
          if (e.code === "EPIPE" || e.code === "ECONNRESET") {
            process.exit(0);
          }
          throw e;
        }
        written += buf.length;
        fs.writeFileSync(${JSON.stringify(tmp)}, String(written));
        fs.renameSync(${JSON.stringify(tmp)}, ${JSON.stringify(progress)});
      }
    `;
    const children: PipedProcess[] = [];
    const base = depsOf({
      fetchFn: (() =>
        Promise.resolve(
          new Response(new ReadableStream<Uint8Array>(), { status: 200 }),
        )) as typeof fetch,
    });
    const deps: TranscodeRouteDeps = {
      ...base.deps,
      spawnPiped: (command, args) => {
        const child =
          command === "ffmpeg"
            ? spawnPiped(process.execPath, ["-e", script])
            : fakeProcessOf(command, args);
        children.push(child);
        return child;
      },
    };
    t.after(() => {
      for (const c of children) {
        c.kill("SIGKILL");
      }
      rmSync(dir, { recursive: true, force: true });
    });
    const res = await createTranscodeRoutes(deps).request(
      `/services/1024?raw=1&quality=${quality}`,
    );
    const reader = res.body!.getReader();
    await reader.read();
    // パイプとキューが埋まって子が write に止まる (書けたバイト数が増えなくなる) のを待つ。
    const written = () => {
      try {
        return Number(readFileSync(progress, "utf8"));
      } catch {
        return 0;
      }
    };
    let last = -1;
    let stable = 0;
    // 上限 (15 秒) はテストの timeout より十分短くする。
    for (let i = 0; i < 150 && stable < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      const now = written();
      stable = now > responseBodyHighWaterMark(quality) && now === last ? stable + 1 : 0;
      last = now;
    }
    assert.ok(
      stable >= 3,
      `15 秒待っても子が write で止まらなかった (書けたバイト数 ${last}、上限 ${responseBodyHighWaterMark(quality)})`,
    );
    const ffmpeg = children.find((c) => !(c as Partial<FakeProcess>).command)!;
    // cancel の前は、子が止まったまま終わっていない。
    assert.equal(
      await Promise.race([ffmpeg.status, Promise.resolve("pending")]),
      "pending",
      "cancel の前に子が終了している",
    );
    const started = Date.now();
    await reader.cancel();
    let giveUp: NodeJS.Timeout | undefined;
    const status = await Promise.race([
      ffmpeg.status,
      new Promise<"timeout">((resolve) => {
        giveUp = setTimeout(() => resolve("timeout"), 5000);
      }),
    ]);
    clearTimeout(giveUp);
    assert.notEqual(status, "timeout", `子が ${Date.now() - started}ms 経っても終了しない`);
    // SIGTERM は無視され、SIGKILL (SIGTERM の 3 秒後) でも終わらせない。書き込みエラーで
    // 自分で process.exit(0) した場合だけを通す。
    assert.deepEqual(status, { code: 0, signal: null }, "子が書き込みエラーで自分で終わっていない");
  },
);
