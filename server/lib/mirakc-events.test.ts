import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSseStream, recordingEventOf, subscribeMirakcEvents } from "./mirakc-events.ts";
import { fakeFetch } from "../test-helpers.ts";

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>) {
  const events: { event: string; data: string }[] = [];
  for await (const event of parseSseStream(stream)) {
    events.push(event);
  }
  return events;
}

test("parseSseStream: event/data の組を空行区切りで取り出す", async () => {
  const events = await collect(
    streamOf([
      "event: recording.started\n",
      'data: {"programId":1}\n',
      "\n",
      ": keep-alive comment\n",
      "\n",
      "event: epg.programs-updated\n",
      'data: {"serviceId":2}\n\n',
    ]),
  );

  assert.deepStrictEqual(events, [
    { event: "recording.started", data: '{"programId":1}' },
    { event: "epg.programs-updated", data: '{"serviceId":2}' },
  ]);
});

test("parseSseStream: チャンク境界が行の途中でも復元する", async () => {
  const events = await collect(
    streamOf(["event: recording.sta", 'rted\ndata: {"programI', 'd":42}\n\n']),
  );

  assert.deepStrictEqual(events, [{ event: "recording.started", data: '{"programId":42}' }]);
});

test("recordingEventOf: 録画開始/終了/失敗イベントのみ kind 付きで返す", () => {
  assert.deepStrictEqual(
    recordingEventOf({
      event: "recording.started",
      data: '{"programId":123}',
    }),
    { kind: "started", programId: 123 },
  );
  assert.deepStrictEqual(
    recordingEventOf({
      event: "recording.stopped",
      data: '{"programId":123}',
    }),
    { kind: "stopped", programId: 123 },
  );
  assert.deepStrictEqual(
    recordingEventOf({
      event: "recording.failed",
      data: '{"programId":123,"reason":{"type":"io-error"}}',
    }),
    { kind: "failed", programId: 123 },
  );
  assert.deepStrictEqual(
    recordingEventOf({
      event: "recording.rescheduled",
      data: '{"programId":123}',
    }),
    null,
  );
  assert.deepStrictEqual(recordingEventOf({ event: "recording.started", data: "broken" }), null);
});

test("subscribeMirakcEvents: イベントを購読し stop で再接続を止める", async () => {
  let connections = 0;
  const received: string[] = [];
  const fetchFn = fakeFetch((input) => {
    assert.deepStrictEqual(String(input), "http://mirakc:40772/events");
    connections++;
    return Promise.resolve(
      new Response(streamOf(['event: recording.started\ndata: {"programId":1}\n\n']), {
        headers: { "content-type": "text/event-stream" },
      }),
    );
  });

  let resolveFirst: () => void;
  const firstEvent = new Promise<void>((resolve) => {
    resolveFirst = resolve;
  });

  const stop = subscribeMirakcEvents({
    eventsUrl: "http://mirakc:40772/events",
    onEvent: (event) => {
      received.push(event.event);
      resolveFirst();
    },
    fetchFn,
    retryDelayMs: 1,
  });

  await firstEvent;
  stop();
  // stop 後は再接続ループが止まる (多少の進行中接続は許容する)。
  const connectionsAtStop = connections;
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepStrictEqual(connections <= connectionsAtStop + 1, true);
  assert.deepStrictEqual(received.includes("recording.started"), true);
});
