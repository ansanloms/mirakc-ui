import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { createDefinitionApp, generateDefinition } from "./openapi.ts";

const require = createRequire(import.meta.url);
const plugin = require("@ansanloms/textlint-plugin-yaml-keys");
const Processor = plugin.default?.Processor ?? plugin.Processor;
const config = require("../../.textlintrc.cjs");
const option = config.plugins["@ansanloms/textlint-plugin-yaml-keys"];

interface TxtNode {
  type: string;
  children?: TxtNode[];
}

const KEYS = ["description", "summary"];

// キーが description / summary で、値が空でない文字列の数を数える。
function countTargets(node: unknown): number {
  if (Array.isArray(node)) {
    return node.reduce((sum: number, item) => sum + countTargets(item), 0);
  }
  if (typeof node !== "object" || node === null) {
    return 0;
  }
  return Object.entries(node).reduce(
    (sum, [key, value]) =>
      sum +
      (KEYS.includes(key) && typeof value === "string" && value.trim() !== ""
        ? 1
        : countTargets(value)),
    0,
  );
}

function countNodes(node: TxtNode, type: string): number {
  return (
    (node.type === type ? 1 : 0) +
    (node.children ?? []).reduce((sum, child) => sum + countNodes(child, type), 0)
  );
}

// 設定の書き損じやプラグインの更新で、OpenAPI の説明文が textlint に届かなくなっても lint:textlint は無出力で通る。
// 抽出が 0 件にならないよう、ここで固定する。
test("OpenAPI の定義の description と summary は、すべて textlint に渡る", async () => {
  const definition = await generateDefinition(createDefinitionApp());
  const text = `${JSON.stringify(definition, null, 2)}\n`;

  assert.ok(new Processor(option).availableExtensions().includes(".json"));

  const plain = new Processor({
    ...option,
    files: option.files.map((file: object) => ({ ...file, markdown: false })),
  });
  const ast: TxtNode = plain.processor(".json").preProcess(text, "dist/openapi.json");

  const expected = countTargets(definition);
  assert.notEqual(expected, 0);
  assert.equal(countNodes(ast, "Paragraph"), expected);
});
