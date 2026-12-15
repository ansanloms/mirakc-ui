/**
 * mirakc-ui 自身の内部 API (/api 配下) の Hono RPC クライアント。型は
 * server/app-type.ts (実装の route) から得る。型だけを import するので、
 * server のコードは client の bundle に入らない。
 */
import { hc } from "hono/client";
import type { AppType } from "../../../server/app-type.ts";

export const internalApi = (fetchFn?: typeof fetch) => hc<AppType>("/", { fetch: fetchFn }).api;

/** 成功 (ok: true) の応答だけに型を絞る。失敗は `${label} api failed: <status>` で throw。 */
export async function ensureOk<R extends Response>(
  res: R,
  label: string,
): Promise<Extract<R, { ok: true }>> {
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`${label} api failed: ${res.status}`);
  }
  return res as Extract<R, { ok: true }>;
}
