import { createMiddleware } from "hono/factory";
import { validator } from "hono-openapi";
import type * as v from "valibot";
import { issueMessage } from "../lib/schemas/common.ts";

// hono の json validator (hono/validator) が JSON とみなす media type と同じ範囲。
// hono はこの判定を export しないので写している。validator が JSON でない本文を {} として検査するのを防ぐため、揃えておく。
const jsonRegex = /^application\/([\w.-]+\+)?json$/i;

// body を取る route で、検査の前に Content-Type が JSON か、本文を JSON として読めるかを見る。
// 満たさなければ { error } の 400 にする (validator 単独だと HTTPException になる)。
// 読んだ本文は Hono がキャッシュするので、後段の validator も読める。
export const requireJsonBody = createMiddleware(async (c, next) => {
  const contentType = c.req.header("Content-Type");
  const mediaType = contentType ? contentType.split(";")[0].trim().toLowerCase() : "";
  if (!jsonRegex.test(mediaType)) {
    return c.json({ error: "content-type must be application/json" }, 400);
  }
  try {
    await c.req.json();
  } catch {
    return c.json({ error: "invalid JSON body" }, 400);
  }
  await next();
});

// schema に合わなければ { error } の 400 を返す。
// validator を包まず 1 つの middleware のまま返すのは、describeRoute が validator の持つ requestBody の定義を読むため。
export const validateJson = <S extends v.GenericSchema>(schema: S) =>
  validator("json", schema, (result, c) => {
    if (!result.success) {
      return c.json({ error: issueMessage(result.error) }, 400);
    }
  });
