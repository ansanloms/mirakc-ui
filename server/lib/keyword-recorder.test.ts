import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildContentPath,
  KEYWORD_RECORDING_TAG,
  runKeywordRecording,
  startKeywordRecordingJob,
} from "./keyword-recorder.ts";
import type { KeywordRule } from "./keyword-rules.ts";
import { fakeFetch } from "../test-helpers.ts";

// 2026-01-02T03:04:05+09:00
const startAt = Temporal.Instant.from("2026-01-01T18:04:05Z").epochMilliseconds;

const services = [
  // テレビA と テレビA-2 は同じ物理チャンネル "27" に相乗りしている。
  {
    id: 3273601024,
    networkId: 32736,
    serviceId: 1024,
    name: "テレビA",
    channel: { channel: "27", type: "GR" },
  },
  {
    id: 3273601025,
    networkId: 32736,
    serviceId: 1025,
    name: "テレビA-2",
    channel: { channel: "27", type: "GR" },
  },
  {
    id: 3273701032,
    networkId: 32737,
    serviceId: 1032,
    name: "テレビB",
    channel: { channel: "25", type: "GR" },
  },
];

function program(overrides: Record<string, unknown> = {}) {
  return {
    id: 327360102706471,
    name: "ニュースウォッチ",
    description: "今日の出来事",
    startAt,
    duration: 30 * 60 * 1000,
    networkId: 32736,
    serviceId: 1024,
    genres: [{ lv1: 0, lv2: 0, un1: 0, un2: 0 }],
    ...overrides,
  };
}

function rule(overrides: Partial<KeywordRule> = {}): KeywordRule {
  return {
    id: "rule-1",
    keyword: "ニュース",
    channels: [],
    genres: [],
    enabled: true,
    createdAt: 0,
    ...overrides,
  };
}

test("buildContentPath: 開始日時_番組ID_番組名.m2ts", () => {
  assert.deepStrictEqual(
    buildContentPath(program(), "Asia/Tokyo"),
    "20260102030405_327360102706471_ニュースウォッチ.m2ts",
  );
});

type FetchCall = { url: string; method: string; body?: unknown };

function fakeMirakc(options: {
  programs: unknown[];
  schedules?: unknown[];
  failPostFor?: number[];
}) {
  const calls: FetchCall[] = [];
  const fetchFn = fakeFetch((input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const call: FetchCall = { url, method };
    if (init?.body) {
      call.body = JSON.parse(String(init.body));
    }
    calls.push(call);

    if (url.endsWith("/programs") && method === "GET") {
      return Promise.resolve(Response.json(options.programs));
    }
    if (url.endsWith("/services") && method === "GET") {
      return Promise.resolve(Response.json(services));
    }
    if (url.endsWith("/recording/schedules") && method === "GET") {
      return Promise.resolve(Response.json(options.schedules ?? []));
    }
    if (url.endsWith("/recording/schedules") && method === "POST") {
      const body = call.body as { programId: number };
      if (options.failPostFor?.includes(body.programId)) {
        return Promise.resolve(new Response("ng", { status: 500 }));
      }
      return Promise.resolve(new Response("created", { status: 201 }));
    }
    return Promise.resolve(new Response("not found", { status: 404 }));
  });
  return { calls, fetchFn };
}

function deps(
  rules: KeywordRule[],
  fetchFn: typeof fetch,
  notifications: { title: string; message: string }[] = [],
) {
  return {
    mirakcApiUrl: "http://mirakc:40772/api",
    listRules: () => Promise.resolve(rules),
    notify: (n: { title: string; message: string }) => {
      notifications.push({ title: n.title, message: n.message });
      return Promise.resolve(true);
    },
    fetchFn,
    now: startAt - 60_000,
    timeZone: "Asia/Tokyo",
  };
}

test("runKeywordRecording: 有効ルールが無ければ何もしない", async () => {
  const { calls, fetchFn } = fakeMirakc({ programs: [program()] });
  const result = await runKeywordRecording(deps([rule({ enabled: false })], fetchFn));
  assert.deepStrictEqual(result.registered, []);
  assert.deepStrictEqual(calls, []);
});

test("runKeywordRecording: 一致した将来番組を予約し通知する", async () => {
  const target = program();
  const { calls, fetchFn } = fakeMirakc({
    programs: [target, program({ id: 2, name: "アニメまつり" })],
  });
  const notifications: { title: string; message: string }[] = [];

  const result = await runKeywordRecording(deps([rule()], fetchFn, notifications));

  assert.deepStrictEqual(result.registered, [{ programId: target.id, keyword: "ニュース" }]);

  const post = calls.find((c) => c.method === "POST");
  assert.deepStrictEqual(post?.url, "http://mirakc:40772/api/recording/schedules");
  assert.deepStrictEqual(post?.body, {
    programId: target.id,
    options: {
      contentPath: "20260102030405_327360102706471_ニュースウォッチ.m2ts",
    },
    tags: [KEYWORD_RECORDING_TAG, "keyword:ニュース"],
  });

  assert.deepStrictEqual(notifications.length, 1);
  assert.deepStrictEqual(notifications[0].title, "録画登録: ニュースウォッチ");
  // キーワード + チャンネル名 + 放送時間 (開始 03:04:05 + 30 分 → 03:34)。
  assert.deepStrictEqual(
    notifications[0].message,
    "キーワード「ニュース」に一致する番組を予約しました。\n" + "テレビA\n2026/01/02 03:04 〜 03:34",
  );
});

test("runKeywordRecording: チャンネル条件は service の channel を解決して判定する", async () => {
  // 番組は networkId 32736 / serviceId 1024 → channel "27"。
  const { calls, fetchFn } = fakeMirakc({ programs: [program()] });

  const matched = await runKeywordRecording(deps([rule({ channels: ["27"] })], fetchFn));
  assert.deepStrictEqual(matched.registered.length, 1);

  const { fetchFn: fetchFn2 } = fakeMirakc({ programs: [program()] });
  const unmatched = await runKeywordRecording(deps([rule({ channels: ["25"] })], fetchFn2));
  assert.deepStrictEqual(unmatched.registered, []);
  assert.deepStrictEqual(calls.filter((c) => c.method === "POST").length, 1);
});

test("runKeywordRecording: チャンネル条件は配下サービスを横断する", async () => {
  // serviceId 1025 (テレビA-2) も channel "27" に属する。
  // channels ["27"] のルールは相乗りサービスの番組も対象にする。
  const onSubService = program({
    id: 327360102506471,
    serviceId: 1025,
    name: "ニュース速報",
  });
  const { calls, fetchFn } = fakeMirakc({ programs: [onSubService] });

  const result = await runKeywordRecording(deps([rule({ channels: ["27"] })], fetchFn));

  assert.deepStrictEqual(result.registered, [{ programId: onSubService.id, keyword: "ニュース" }]);
  assert.deepStrictEqual(calls.filter((c) => c.method === "POST").length, 1);
});

test("runKeywordRecording: ジャンル・期間の条件も適用される", async () => {
  const { fetchFn } = fakeMirakc({ programs: [program()] });
  const result = await runKeywordRecording(deps([rule({ genres: [7] })], fetchFn));
  assert.deepStrictEqual(result.registered, []);

  const { fetchFn: fetchFn2 } = fakeMirakc({ programs: [program()] });
  // startAt は Asia/Tokyo で 2026-01-02。当日 (TZ 付き) の範囲に収まる。
  const inPeriod = await runKeywordRecording(
    deps(
      [
        rule({
          from: "2026-01-02T00:00:00+09:00",
          to: "2026-01-02T23:59:59+09:00",
        }),
      ],
      fetchFn2,
    ),
  );
  assert.deepStrictEqual(inPeriod.registered.length, 1);
});

test("runKeywordRecording: 予約済み・過去の番組はスキップする", async () => {
  const past = program({ id: 1, startAt: startAt - 86_400_000 });
  const scheduled = program({ id: 2 });
  const fresh = program({ id: 3 });
  const { calls, fetchFn } = fakeMirakc({
    programs: [past, scheduled, fresh],
    schedules: [{ program: { id: 2 }, state: "scheduled", tags: [] }],
  });

  const result = await runKeywordRecording(deps([rule()], fetchFn));

  assert.deepStrictEqual(result.registered, [{ programId: 3, keyword: "ニュース" }]);
  assert.deepStrictEqual(calls.filter((c) => c.method === "POST").length, 1);
});

test("runKeywordRecording: 複数ルール一致でも 1 番組 1 予約", async () => {
  const { calls, fetchFn } = fakeMirakc({ programs: [program()] });

  const result = await runKeywordRecording(
    deps([rule(), rule({ id: "rule-2", keyword: "ウォッチ" })], fetchFn),
  );

  assert.deepStrictEqual(result.registered.length, 1);
  assert.deepStrictEqual(calls.filter((c) => c.method === "POST").length, 1);
});

test("startKeywordRecordingJob: trigger は debounce され 1 回の実行に畳まれる", async () => {
  let runs = 0;
  const job = startKeywordRecordingJob(
    {
      mirakcApiUrl: "http://mirakc:40772/api",
      timeZone: "Asia/Tokyo",
      listRules: () => {
        runs++;
        return Promise.resolve([]);
      },
      notify: () => Promise.resolve(true),
    },
    { intervalMs: 60_000, debounceMs: 20 },
  );

  try {
    // 起動時に 1 回実行される。
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.deepStrictEqual(runs, 1);

    // 短時間に連発した trigger (EPG 更新のバースト想定) は 1 回に畳まれる。
    job.trigger();
    job.trigger();
    job.trigger();
    assert.deepStrictEqual(runs, 1);

    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.deepStrictEqual(runs, 2);
  } finally {
    job.stop();
  }
});

test("startKeywordRecordingJob: stop 後は trigger しても実行されない", async () => {
  let runs = 0;
  const job = startKeywordRecordingJob(
    {
      mirakcApiUrl: "http://mirakc:40772/api",
      timeZone: "Asia/Tokyo",
      listRules: () => {
        runs++;
        return Promise.resolve([]);
      },
      notify: () => Promise.resolve(true),
    },
    { intervalMs: 60_000, debounceMs: 5 },
  );

  await new Promise((resolve) => setTimeout(resolve, 10));
  job.trigger();
  job.stop();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepStrictEqual(runs, 1);
});

test("startKeywordRecordingJob: 実行中の trigger は完了後にもう 1 回だけ走る", async () => {
  let runs = 0;
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const job = startKeywordRecordingJob(
    {
      mirakcApiUrl: "http://mirakc:40772/api",
      timeZone: "Asia/Tokyo",
      listRules: async () => {
        runs++;
        if (runs === 1) {
          // 起動時の実行を意図的に長引かせる。
          await gate;
        }
        return [];
      },
      notify: () => Promise.resolve(true),
    },
    { intervalMs: 60_000, debounceMs: 1 },
  );

  try {
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.deepStrictEqual(runs, 1);

    // 実行中に届いた trigger は並行実行にならず、完了後に 1 回だけ走る。
    job.trigger();
    job.trigger();
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.deepStrictEqual(runs, 1);

    release();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepStrictEqual(runs, 2);
  } finally {
    job.stop();
  }
});

test("runKeywordRecording: 予約 POST が失敗しても他の番組を続行する", async () => {
  const a = program({ id: 1 });
  const b = program({ id: 2 });
  const { fetchFn } = fakeMirakc({ programs: [a, b], failPostFor: [1] });
  const notifications: { title: string; message: string }[] = [];

  const result = await runKeywordRecording(deps([rule()], fetchFn, notifications));

  assert.deepStrictEqual(result.registered, [{ programId: 2, keyword: "ニュース" }]);
  assert.deepStrictEqual(notifications.length, 1);
});
