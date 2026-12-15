import type { Context, TypedResponse } from "hono";
import type { ContentlessStatusCode, StatusCode } from "hono/utils/http-status";
import { resolver } from "hono-openapi";
import type * as v from "valibot";
import { responseErrorSchema } from "../lib/schemas/common.ts";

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

// route の describeRoute に書く定義の部品。
// json()・errorResponse()・empty() の戻り値は responses の宣言になり、handler の戻り値の型も導く (ResponsesOf)。
type Schema = Parameters<typeof resolver>[0];
type Examples = Record<string, { value: unknown }>;

// 例の値を OpenAPI の Example Object にする。
const toExamples = (examples: Record<string, unknown> | undefined): Examples | undefined =>
  examples === undefined
    ? undefined
    : Object.fromEntries(Object.entries(examples).map(([name, value]) => [name, { value }]));

export const json = <S extends Schema & v.GenericSchema>(
  description: string,
  schema: S,
  examples?: Record<string, unknown>,
): Declared<v.InferOutput<S>> & {
  description: string;
  content: {
    "application/json": { schema: ReturnType<typeof resolver>; examples?: Examples };
  };
} => ({
  description,
  content: { "application/json": { schema: resolver(schema), examples: toExamples(examples) } },
});

/** `{ error: string }` の 400/404/502 等。例は error の文言から 1 つ作る。 */
export const errorResponse = (description: string, example?: string) =>
  json(
    description,
    responseErrorSchema,
    example === undefined ? undefined : { default: { error: example } },
  );

// body を持たない応答。
export const empty = (description: string): Declared<unknown> & { description: string } => ({
  description,
});

// describeRoute の requestBody。
export const body = (schema: Schema, description: string, examples?: Record<string, unknown>) => ({
  required: true,
  description,
  content: { "application/json": { schema: resolver(schema), examples: toExamples(examples) } },
});

// path の id の文書。実装は uuid で検証しない (uuid でない id は 404 で扱う)。
export const idParam = (description: string) => ({
  in: "path" as const,
  name: "id",
  required: true,
  description,
  schema: { type: "string" as const, format: "uuid" },
});

type SchemaOf = Schema & v.GenericSchema;
type Example = { description: string; examples: Record<string, unknown> };

/**
 * CRUD route (一覧・登録・更新・削除) の応答表。get/post/put/delete をそれぞれ describeRoute の
 * responses にし、同じ値から handler の戻り値の型 (ResponsesOf) も導く。
 */
export const crudResponses = <L extends SchemaOf, C extends SchemaOf, U extends SchemaOf>(o: {
  list: { schema: L; examples: Record<string, unknown> };
  create: { schema: C } & Example;
  update: { schema: U } & Example;
  invalidExample: string;
  notFound: { description: string; example: string };
}) => {
  const invalid = errorResponse("入力が不正な場合。", o.invalidExample);
  const notFound = errorResponse(o.notFound.description, o.notFound.example);
  return {
    get: { 200: json("処理成功時。", o.list.schema, o.list.examples) },
    post: {
      201: json(o.create.description, o.create.schema, o.create.examples),
      400: invalid,
    },
    put: {
      200: json(o.update.description, o.update.schema, o.update.examples),
      400: invalid,
      404: notFound,
    },
    delete: {
      204: empty("削除成功時。レスポンスボディは持たない。"),
      404: notFound,
    },
  };
};

// handler の 404 応答。crudResponses の 404 と同じ `{ error }` を返す。
export const notFoundJson = (c: Context, error: string) => c.json({ error }, 404);

export const plainText = (status: number, message: string) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
