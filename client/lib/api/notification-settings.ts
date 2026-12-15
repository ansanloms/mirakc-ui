/**
 * 通知設定 API (/api/notification-settings) のクライアント。
 *
 * mirakc-ui 自身の Hono が提供するため $api (mirakc の OpenAPI 由来) には
 * 含まれない。Hono RPC (internal.ts) を薄くラップする。型は server の route から得る。
 */
import type { InferResponseType } from "hono/client";
import { ensureOk, internalApi } from "./internal.ts";

type Api = ReturnType<typeof internalApi>["notification-settings"];

export type NotificationSettings = InferResponseType<Api["$get"], 200>;

/** 設定を取得する (未保存なら既定値が返る)。 */
export async function fetchNotificationSettings(
  fetchFn?: typeof fetch,
): Promise<NotificationSettings> {
  const res = await ensureOk(
    await internalApi(fetchFn)["notification-settings"].$get(),
    "notification-settings",
  );
  return await res.json();
}

/** 設定を保存する (全上書き)。 */
export async function saveNotificationSettings(
  settings: NotificationSettings,
  fetchFn?: typeof fetch,
): Promise<NotificationSettings> {
  const res = await ensureOk(
    await internalApi(fetchFn)["notification-settings"].$put({ json: settings }),
    "notification-settings",
  );
  return await res.json();
}

/** 入力中の webhookUrl で Discord へテスト通知を送る。失敗は throw。 */
export async function sendTestDiscord(
  target: { webhookUrl: string },
  fetchFn?: typeof fetch,
): Promise<void> {
  const res = await ensureOk(
    await internalApi(fetchFn)["notification-settings"].test.discord.$post({ json: target }),
    "notification-settings",
  );
  await res.body?.cancel();
}
