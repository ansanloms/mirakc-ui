// 実装から OpenAPI の定義を作り、dist/openapi.json に書く。
import { mkdirSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import { createDefinitionApp, generateDefinition } from "../server/openapi/openapi.ts";

const out = path.join(import.meta.dirname, "../dist/openapi.json");
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(await generateDefinition(createDefinitionApp()), null, 2)}\n`);
