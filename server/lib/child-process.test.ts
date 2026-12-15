import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { test } from "node:test";
import { spawnPiped, terminate } from "./child-process.ts";

const GRACE_MS = 100;

function fakeChild(opts: { throwOnKill?: boolean } = {}) {
  const kills: NodeJS.Signals[] = [];
  return {
    kills,
    kill(signal: NodeJS.Signals) {
      kills.push(signal);
      if (opts.throwOnKill) {
        throw new Error("already exited");
      }
    },
  };
}

test("terminate: SIGTERM をすぐ送り、猶予の後に SIGKILL を送る", async () => {
  const child = fakeChild();
  terminate([child], GRACE_MS);
  assert.deepEqual(child.kills, ["SIGTERM"]);
  await sleep(GRACE_MS + 100);
  assert.deepEqual(child.kills, ["SIGTERM", "SIGKILL"]);
});

test("terminate: 全員へ同じ順で送る", async () => {
  const a = fakeChild();
  const b = fakeChild();
  terminate([a, b], GRACE_MS);
  assert.deepEqual(a.kills, ["SIGTERM"]);
  assert.deepEqual(b.kills, ["SIGTERM"]);
  await sleep(GRACE_MS + 100);
  assert.deepEqual(a.kills, ["SIGTERM", "SIGKILL"]);
  assert.deepEqual(b.kills, ["SIGTERM", "SIGKILL"]);
});

test("terminate: 猶予の前に cancel すれば SIGKILL を送らない", async () => {
  const child = fakeChild();
  const killer = terminate([child], GRACE_MS);
  killer.cancel();
  await sleep(GRACE_MS + 100);
  assert.deepEqual(child.kills, ["SIGTERM"]);
});

test("terminate: kill が投げても残りの子へ送り、SIGKILL も送る", async () => {
  const dead = fakeChild({ throwOnKill: true });
  const alive = fakeChild();
  terminate([dead, alive], GRACE_MS);
  assert.deepEqual(alive.kills, ["SIGTERM"]);
  await sleep(GRACE_MS + 100);
  assert.deepEqual(dead.kills, ["SIGTERM", "SIGKILL"]);
  assert.deepEqual(alive.kills, ["SIGTERM", "SIGKILL"]);
});

test("terminate: 子が無くても投げない", () => {
  terminate([], GRACE_MS).cancel();
});

test("spawnPiped: 存在しないコマンドでも status は { code: null, signal: null } で解決する", async () => {
  const child = spawnPiped("mirakc-ui-no-such-command", []);
  assert.deepEqual(await child.status, { code: null, signal: null });
});
