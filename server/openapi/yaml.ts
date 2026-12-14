import { Document, isScalar, Scalar, visit } from "yaml";

// textlint-plugin-yaml-keys は引用符付きの scalar を既定で抽出しない。
// 検査対象のキーの文字列値は、引用符に落ちない block scalar で書く。
export const PROSE_KEYS: ReadonlySet<string> = new Set(["description", "summary"]);

// 文字列値を持つ description・summary の Pair を、値の Scalar ごとに渡す。
export function proseScalars(doc: Document.Parsed | Document): Scalar<string>[] {
  const found: Scalar<string>[] = [];
  visit(doc, {
    Pair(_key, pair) {
      if (
        isScalar(pair.key) &&
        typeof pair.key.value === "string" &&
        PROSE_KEYS.has(pair.key.value) &&
        isScalar(pair.value) &&
        typeof pair.value.value === "string"
      ) {
        found.push(pair.value as Scalar<string>);
      }
    },
  });
  return found;
}

// OpenAPI の定義を、description・summary を block scalar にした YAML の文字列にする。
export function stringifyDefinition(definition: unknown): string {
  const doc = new Document(definition, { aliasDuplicateObjects: false });
  for (const scalar of proseScalars(doc)) {
    scalar.type = Scalar.BLOCK_LITERAL;
  }
  return doc.toString({ lineWidth: 0 });
}
