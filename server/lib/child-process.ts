/**
 * 子プロセスの起動と終了処理。server 専用 (`node:` に依存する)。
 * stream を Response に流す構成での cleanup の考え方は `.claude/rules/tips.md` の「子プロセスの管理」にある。
 */

import { spawn } from "node:child_process";
import { once } from "node:events";
import { Readable, Writable } from "node:stream";

/** stdin / stdout / stderr を Web Streams で扱う子プロセス。 */
export type PipedProcess = {
  stdin: WritableStream<Uint8Array>;
  stdout: ReadableStream<Uint8Array>;
  stderr: ReadableStream<Uint8Array>;
  /** 終了 (起動失敗を含む) で resolve する。 */
  status: Promise<{ code: number | null; signal: NodeJS.Signals | null }>;
  kill(signal: NodeJS.Signals): void;
};

/** command を stdio すべて pipe で起動する。 */
export function spawnPiped(command: string, args: string[]): PipedProcess {
  const child = spawn(command, args, { stdio: ["pipe", "pipe", "pipe"] });
  // 起動失敗 (コマンドが無い等) は error だけが届く。受け手が無いとプロセスごと
  // 落ちるため、once とは別に listen する。起動失敗は終了として扱う。
  child.on("error", (e) => {
    console.error(`[transcode] ${command} error:`, e);
  });
  const status = once(child, "exit").then(
    (exitArgs) => {
      const [code, signal] = exitArgs as [number | null, NodeJS.Signals | null];
      return { code, signal };
    },
    () => ({ code: null, signal: null }),
  );
  // 子プロセスが先に終わると stdin への書き込みが EPIPE になる。pipeTo の
  // reject と exit 経路で cleanup するので、ここでは握りつぶす。
  child.stdin.on("error", () => {});
  return {
    stdin: Writable.toWeb(child.stdin) as WritableStream<Uint8Array>,
    stdout: Readable.toWeb(child.stdout) as ReadableStream<Uint8Array>,
    stderr: Readable.toWeb(child.stderr) as ReadableStream<Uint8Array>,
    status,
    kill(signal) {
      child.kill(signal);
    },
  };
}

/** 子プロセスの stderr を改行単位で prefix 付きログに流す。 */
export function pipeStderr(src: ReadableStream<Uint8Array>, prefix: string): void {
  (async () => {
    const reader = src.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (line) {
          console.error(`${prefix} ${line}`);
        }
      }
    }
    buf += decoder.decode();
    if (buf) {
      console.error(`${prefix} ${buf}`);
    }
  })().catch(() => {
    // プロセス終了時の破損ストリームは無視
  });
}

/**
 * 子プロセスへ SIGTERM を送り、`graceMs` 後に SIGKILL を送る。SIGKILL は子が終わっても
 * 送るので、終わったら返り値の `cancel` でタイマーを止める (残すと `graceMs` の間プロセスを生かす)。
 * 終了済みの子への kill が投げても無視する。
 */
export function terminate(
  children: readonly { kill(signal: NodeJS.Signals): unknown }[],
  graceMs: number,
): { cancel(): void } {
  const send = (signal: NodeJS.Signals) => {
    for (const child of children) {
      try {
        child.kill(signal);
      } catch {
        // already exited
      }
    }
  };
  send("SIGTERM");
  const timer = setTimeout(() => send("SIGKILL"), graceMs);
  return {
    cancel() {
      clearTimeout(timer);
    },
  };
}
