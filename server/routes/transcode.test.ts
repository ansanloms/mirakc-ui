import assert from "node:assert/strict";
import { test } from "node:test";
import { createTranscodeRoutes, type PipedProcess, type TranscodeRouteDeps } from "./transcode.ts";

type FakeProcess = PipedProcess & {
  command: string;
  args: string[];
  kills: NodeJS.Signals[];
  exit(): void;
};

function fakeProcessOf(command: string, args: string[]): FakeProcess {
  let exit!: () => void;
  const status = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => {
    exit = () => resolve({ code: 0, signal: null });
  });
  const kills: NodeJS.Signals[] = [];
  return {
    command,
    args,
    stdin: new WritableStream<Uint8Array>(),
    stdout: new ReadableStream<Uint8Array>(),
    stderr: new ReadableStream<Uint8Array>(),
    status,
    kills,
    exit,
    kill(signal) {
      kills.push(signal);
    },
  };
}

/** 呼び出しを記録する deps を作る。fetchFn の指定が無ければ 500 を返す。指定した fetchFn の呼び出しも記録する。 */
function depsOf(overrides: Partial<TranscodeRouteDeps> = {}) {
  const fetchCalls: string[] = [];
  const fetchSignals: (AbortSignal | null | undefined)[] = [];
  const spawned: FakeProcess[] = [];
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
    ...overrides,
    fetchFn: ((input: RequestInfo | URL, init?: RequestInit) => {
      fetchCalls.push(String(input));
      fetchSignals.push(init?.signal);
      return innerFetch(input, init);
    }) as typeof fetch,
  };
  return { deps, fetchCalls, fetchSignals, spawned };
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

test("上流が非 OK ならその status を返し、上流の body を cancel して子プロセスを起動しない", async () => {
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    cancel() {
      cancelled = true;
    },
  });
  const { deps, spawned } = depsOf({
    fetchFn: (() => Promise.resolve(new Response(body, { status: 404 }))) as typeof fetch,
  });
  const res = await createTranscodeRoutes(deps).request("/services/1024");
  assert.equal(res.status, 404);
  await res.body?.cancel();
  assert.equal(cancelled, true);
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
