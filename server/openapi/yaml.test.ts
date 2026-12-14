import assert from "node:assert/strict";
import { test } from "node:test";
import { isAlias, isNode, parse, parseDocument, Scalar, visit } from "yaml";
import { createDefinitionApp, generateDefinition } from "./openapi.ts";
import { proseScalars, stringifyDefinition } from "./yaml.ts";

const definition = async () => generateDefinition(createDefinitionApp());

// Alias ノードと anchor 付きノードの数を返す。
const countAnchorsAndAliases = (yaml: string) => {
  let count = 0;
  visit(parseDocument(yaml), (_key, node) => {
    if (isAlias(node) || (isNode(node) && node.anchor)) {
      count++;
    }
  });
  return count;
};

test("YAML をパースすると JSON の定義と一致する", async () => {
  const def = await definition();
  assert.deepEqual(parse(stringifyDefinition(def)), JSON.parse(JSON.stringify(def)));
});

test("description・summary の文字列値は、すべて block scalar で出る", async () => {
  const doc = parseDocument(stringifyDefinition(await definition()));
  const scalars = proseScalars(doc);
  assert.ok(scalars.length > 0);
  const quoted = scalars.filter((s) => s.type !== Scalar.BLOCK_LITERAL).map((s) => s.value);
  assert.deepEqual(quoted, []);
});

test("引用符に落ちやすい値も block scalar で出る", () => {
  const def = {
    summary: "1 行",
    description: "`code` から始まる: 説明 # あり",
    properties: { description: { type: "string", description: "段落 1\n\n段落 2" } },
  };
  const yaml = stringifyDefinition(def);
  assert.deepEqual(parse(yaml), def);
  const scalars = proseScalars(parseDocument(yaml));
  assert.equal(scalars.length, 3);
  assert.ok(scalars.every((s) => s.type === Scalar.BLOCK_LITERAL));
});

test("書き出した YAML にアンカー・エイリアスが無い", async () => {
  assert.equal(countAnchorsAndAliases(stringifyDefinition(await definition())), 0);
});

test("共有参照を持つ定義でも、両方の description が block scalar で出る", () => {
  const shared = { type: "string", description: "共有される説明" };
  const def = { properties: { a: shared, b: shared } };
  const yaml = stringifyDefinition(def);
  assert.equal(countAnchorsAndAliases(yaml), 0);
  const scalars = proseScalars(parseDocument(yaml));
  assert.equal(scalars.length, 2);
  assert.ok(scalars.every((s) => s.type === Scalar.BLOCK_LITERAL));
});
