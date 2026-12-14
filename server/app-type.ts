import type { createApp } from "./app.ts";

/** client の Hono RPC (`hc<AppType>`) が読む app の型。 */
export type AppType = ReturnType<typeof createApp>;
