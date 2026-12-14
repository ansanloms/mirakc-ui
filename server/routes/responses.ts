import { resolver } from "hono-openapi";
import type * as v from "valibot";
import { responseErrorSchema } from "../lib/schemas/common.ts";
import type { Declared } from "./response.ts";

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
