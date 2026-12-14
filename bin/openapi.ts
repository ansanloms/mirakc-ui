// 実装から OpenAPI の定義を作り、dist/openapi.json に書く。
import { mkdirSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import { createDefinitionApp, generateDefinition } from "../server/openapi/openapi.ts";

const definition = await generateDefinition(createDefinitionApp());
const dist = path.join(import.meta.dirname, "../dist");
mkdirSync(dist, { recursive: true });
writeFileSync(path.join(dist, "openapi.json"), `${JSON.stringify(definition, null, 2)}\n`);
