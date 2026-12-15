import { createKv, type Kv } from "./store/kv.ts";

/** URL (文字列) と init を受けて Response を返す handler から、`typeof fetch` を作る。 */
export function fakeFetch(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
): typeof fetch {
  return ((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(handler(String(input), init))) as typeof fetch;
}

/** 呼ばれるたびに、新しい Response (body・status 指定) で解決する `typeof fetch`。 */
export function fetchResolving(body: BodyInit | null, status: number): typeof fetch {
  return fakeFetch(() => new Response(body, { status }));
}

/** 常に reject する `typeof fetch`。 */
export function fetchRejecting(error: unknown): typeof fetch {
  return (() => Promise.reject(error)) as typeof fetch;
}

/** メモリ上の Kv を開いて fn に渡し、終わったら (失敗しても) close する。 */
export async function withMemoryKv<T>(fn: (kv: Kv) => Promise<T>): Promise<T> {
  const kv = createKv(":memory:");
  try {
    return await fn(kv);
  } finally {
    await kv.close();
  }
}
