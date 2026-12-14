// 実装から OpenAPI の定義を作り、dist/openapi.json と dist/openapi.yaml に書く。
// yaml は textlint 用。description と summary を block scalar で書く (server/openapi/yaml.ts)。
import { mkdirSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import { createDefinitionApp, generateDefinition } from "../server/openapi/openapi.ts";
import { stringifyDefinition } from "../server/openapi/yaml.ts";

const definition = await generateDefinition(createDefinitionApp());
const dist = path.join(import.meta.dirname, "../dist");
mkdirSync(dist, { recursive: true });
writeFileSync(path.join(dist, "openapi.json"), `${JSON.stringify(definition, null, 2)}\n`);
writeFileSync(path.join(dist, "openapi.yaml"), stringifyDefinition(definition));
