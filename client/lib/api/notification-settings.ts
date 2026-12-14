/**
 * ntfy 通知設定 API (/api/notification-settings) のクライアント。
 *
 * mirakc-ui 自身の Hono が提供するため $api (mirakc の OpenAPI 由来) には
 * 含まれない。Hono RPC (internal.ts) を薄くラップする。型は server の route から得る。
 */
import type { InferResponseType } from "hono/client";
import { internalApi } from "./internal.ts";

type Api = ReturnType<typeof internalApi>["notification-settings"];

export type NotificationSettings = InferResponseType<Api["$get"], 200>;

// 成功 (ok: true) の応答だけに型を絞る。失敗は throw。
async function ensureOk<R extends Response>(res: R): Promise<Extract<R, { ok: true }>> {
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`notification-settings api failed: ${res.status}`);
  }
  return res as Extract<R, { ok: true }>;
}

/** 設定を取得する (未保存なら既定値が返る)。 */
export async function fetchNotificationSettings(
  fetchFn?: typeof fetch,
): Promise<NotificationSettings> {
  const res = await ensureOk(await internalApi(fetchFn)["notification-settings"].$get());
  return await res.json();
}

/** 設定を保存する (全上書き)。 */
export async function saveNotificationSettings(
  settings: NotificationSettings,
  fetchFn?: typeof fetch,
): Promise<NotificationSettings> {
  const res = await ensureOk(
    await internalApi(fetchFn)["notification-settings"].$put({ json: settings }),
  );
  return await res.json();
}

/** 入力中の url / token で ntfy へテスト通知を送る。失敗は throw。 */
export async function sendTestNtfy(
  target: { url: string; token: string },
  fetchFn?: typeof fetch,
): Promise<void> {
  const res = await ensureOk(
    await internalApi(fetchFn)["notification-settings"].test.ntfy.$post({ json: target }),
  );
  await res.body?.cancel();
}

/** 入力中の webhookUrl で Discord へテスト通知を送る。失敗は throw。 */
export async function sendTestDiscord(
  target: { webhookUrl: string },
  fetchFn?: typeof fetch,
): Promise<void> {
  const res = await ensureOk(
    await internalApi(fetchFn)["notification-settings"].test.discord.$post({ json: target }),
  );
  await res.body?.cancel();
}
