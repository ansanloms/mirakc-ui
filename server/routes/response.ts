import type { TypedResponse } from "hono";
import type { ContentlessStatusCode, StatusCode } from "hono/utils/http-status";

// operation ごとの対応表 (status がキー、body が値) を、
// Hono の TypedResponse の union にする。handler の戻り値の型に付ける。
// body を持たない応答は "body" の応答にする。該当するのは、status が
// ContentlessStatusCode (204 等) の場合と、body が unknown の場合。
// それ以外は JSON の body を持つ応答として扱う。
type OperationResponse<Responses extends Record<string, unknown>> = {
  [Status in keyof Responses & string]: Status extends `${infer Code extends StatusCode}`
    ? Code extends ContentlessStatusCode
      ? TypedResponse<null, Code, "body">
      : unknown extends Responses[Status]
        ? TypedResponse<null, Code, "body">
        : TypedResponse<Responses[Status], Code, "json">
    : never;
}[keyof Responses & string];

// 応答の宣言 (json()・errorResponse()・empty()) が型だけで持つ body の型。実行時には key が無い。
declare const bodyType: unique symbol;
export type Declared<Body> = { readonly [bodyType]?: Body };

// responses の宣言 (status -> json()/errorResponse()/empty()) から、handler の戻り値の型を導く。
// 宣言の key は数値なので、OperationResponse が読む文字列の key にする。
export type ResponsesOf<R> = OperationResponse<{
  [K in keyof R & (string | number) as `${K}`]: R[K] extends Declared<infer Body> ? Body : unknown;
}>;
