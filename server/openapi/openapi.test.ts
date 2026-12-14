import assert from "node:assert/strict";
import { test } from "node:test";
import { createDefinitionApp, generateDefinition } from "./openapi.ts";

type Obj = Record<string, any>;

const METHODS = ["get", "put", "post", "delete", "patch"];

// 生成した定義の operation を `METHOD /path/:param` の形で集める。
async function definedOperations() {
  const generated = JSON.parse(JSON.stringify(await generateDefinition(createDefinitionApp())));
  return new Set(
    Object.entries<Obj>(generated.paths).flatMap(([route, item]) =>
      METHODS.filter((method) => item[method] !== undefined).map(
        // 定義の {id} は、Hono の :id に当たる。
        (method) => `${method.toUpperCase()} ${route.replace(/\{(\w+)\}/g, ":$1")}`,
      ),
    ),
  );
}

// 登録済みの route のうち、mirakc のプロキシ以外の /api/ 配下は、すべて生成した定義にある。
// describeRoute を付け忘れた route を落とす。
test("登録済みの内部 API の route は、すべて生成した定義にある", async () => {
  const defined = await definedOperations();
  const registered = [
    ...new Set(
      createDefinitionApp()
        .routes.filter(
          (route) =>
            route.method !== "ALL" &&
            route.path.startsWith("/api/") &&
            !route.path.startsWith("/api/mirakc"),
        )
        .map((route) => `${route.method} ${route.path}`),
    ),
  ];

  assert.notDeepEqual(registered, []);
  assert.deepEqual(
    registered.filter((name) => !defined.has(name)),
    [],
  );
});

test("mirakc のプロキシと静的配信は定義に出ない", async () => {
  const defined = [...(await definedOperations())];

  assert.deepEqual(
    defined.filter((name) => !name.split(" ")[1]!.startsWith("/api/")),
    [],
  );
  assert.deepEqual(
    defined.filter((name) => name.split(" ")[1]!.startsWith("/api/mirakc")),
    [],
  );
});
