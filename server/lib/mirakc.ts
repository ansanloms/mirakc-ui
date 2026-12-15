/**
 * mirakc の各エンドポイント URL の構築。
 *
 * 環境変数 `MIRAKC_URL` は mirakc のベース URL (例: http://mirakc:40772) を
 * 指し、Web API (`/api`) と SSE (`/events`) はここから組み立てる。
 * `/events` は `/api` の外 (ルート直下) にマウントされているため、
 * API の URL だけでは導出できない — ベース URL を単一ソースにする。
 */

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/** mirakc の Web API のベース URL (`${MIRAKC_URL}/api`)。 */
export function mirakcApiUrlOf(mirakcUrl: string): string {
  return `${trimTrailingSlash(mirakcUrl)}/api`;
}

/** mirakc の SSE エンドポイント (`${MIRAKC_URL}/events`)。 */
export function mirakcEventsUrlOf(mirakcUrl: string): string {
  return `${trimTrailingSlash(mirakcUrl)}/events`;
}

/** マッチングに使う番組情報 (MirakurunProgram のサブセット)。 */
export type ProgramLike = {
  id: number;
  name?: string | null;
  description?: string | null;
  startAt: number;
  duration: number;
  networkId: number;
  serviceId: number;
  genres?: { lv1: number }[] | null;
};

/** 通知文面に使う番組情報。mirakc の応答の欠けも許す。 */
export type ProgramInfo = {
  name?: string | null;
  startAt?: number;
  duration?: number;
  networkId?: number;
  serviceId?: number;
};

/** チャンネル解決・チャンネル名表示に使うサービス情報のサブセット。 */
export type ServiceLike = {
  networkId: number;
  serviceId: number;
  name: string;

  /** 番組の属するチャンネル。channel.channel をルールの一致判定に使う。 */
  channel: { channel: string };
};

/** mirakc が成功以外の状態を返したときのエラー。 */
export class MirakcHttpError extends Error {
  readonly status: number;

  constructor(url: string, status: number) {
    super(`GET ${url} failed: ${status}`);
    this.name = "MirakcHttpError";
    this.status = status;
  }
}

/** mirakc から JSON を GET する。成功以外の状態は MirakcHttpError で投げる。 */
export async function fetchMirakcJson<T>(fetchFn: typeof fetch, url: string): Promise<T> {
  const res = await fetchFn(url);
  if (!res.ok) {
    await res.body?.cancel();
    throw new MirakcHttpError(url, res.status);
  }
  return (await res.json()) as T;
}
