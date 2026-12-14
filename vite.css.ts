import type { CSSOptions } from "vite";

// vite.config.ts・vitest.config.ts・.storybook/vite.config.ts は互いを読まないため、
// CSS の変換設定をここに集めて 3 つから読む。
// 本体 (vite.config.ts) は cssTarget を build.cssTarget へ、Storybook は build.target へ渡す。
//
// 対象ブラウザの版。light-dark() をネイティブ対応した最初の版を指す。
// build.cssTarget と lightningcss.targets の両方をここから作る。
// 未指定だと Vite が古い既定を入れ、light-dark() が prefers-color-scheme 依存の
// 代替表現に書き換わって、<html> の color-scheme が配色へ反映されなくなる。
const browsers = {
  chrome: [123, 0],
  edge: [123, 0],
  firefox: [120, 0],
  safari: [17, 5],
  ios_saf: [17, 5],
} as const;

// esbuild 形式の名前 (ios_saf は ios)。
const esbuildName = (name: string) => (name === "ios_saf" ? "ios" : name);

export const cssTarget: string[] = Object.entries(browsers).map(
  ([name, [major, minor]]) => `${esbuildName(name)}${major}${minor ? `.${minor}` : ""}`,
);

// targets の値は (major << 16) | (minor << 8) | patch の 24 bit 整数
// (https://lightningcss.dev/transpilation.html)。
const targets = Object.fromEntries(
  Object.entries(browsers).map(([name, [major, minor]]) => [name, (major << 16) | (minor << 8)]),
);

export const css: CSSOptions = {
  transformer: "lightningcss",
  lightningcss: {
    drafts: { customMedia: true },
    targets,
  },
};
