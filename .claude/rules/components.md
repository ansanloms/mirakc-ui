# コンポーネント実装ルール

`client/components/` 配下のコンポーネントが従う規約。

## Atomic Design

- `atoms` → `molecules` → `organisms` → `templates` の 4 層で構成する。層内はドメイン別のサブディレクトリ（`Program/`・`Watch/`）で整理してよい。
- 上位層が下位層を import する。下位層は上位層を import しない。
- templates はデータを props で受け取り、API を持たない。

## Storybook とユニットテスト

- すべてのコンポーネントに co-located な `*.stories.tsx` と `*.test.tsx` を用意する。
- story は代表の 1 つに加え、props のバリエーション（状態違い・空状態・エラー等）も作る。共有モックは `client/lib/fixtures.ts`、router を要する story は `client/lib/storybook.tsx` の decorator を使う。
- テストの実益が乏しい表示専用のコンポーネントにも、空のテストファイルを置く。理由: 網羅性を担保する。
- 分岐（props による出し分け・空状態・状態バッジ等）を持つコンポーネントは、その分岐を踏むテストを書く。
- client のテストは Vitest で、server のテストは `node --test` で走らせる。理由: `.module.css`・`.svg?react` は Vite の変換パイプラインが解決する。
- `@vitejs/plugin-react` は付けない。理由: Vite のバージョン不整合で使えない。JSX 変換は Vitest 既定のトランスフォーマ（oxc）に任せる。

## 外部依存は props で注入する

- 外部依存に当たるものは、すべて props 等で注入できるようにする。対象は次のとおり。
  - 副作用を持つライブラリ（`mpegts.js`・`aribb24.js`）
  - 現在時刻
  - 画面幅・メディアクエリ判定
  - `fetch` やストリーム供給（実況コメント等）
  - ルーティング（`Link` 等）と翻訳（`t`）
- データ取得（API 呼び出し）は route 側で行い、props で渡す。

## SVG

- `<svg>` をインラインで書かない。`client/assets/images/` に `*.svg` として置き、import して使う。

## CSS

- 絶対値のサイズは `rem` を使い、0.4 単位に揃える。
- `font-size` は、0.4 へ揃えるとタイプスケールの段差が潰れる場合に限り、段差を保てる値にしてよい。
- `px` を使ってよいのは次の値に限る。
  - 1px のボーダー・区切り線
  - メディア・コンテナクエリのブレークポイント
  - 画像・動画の実ピクセルに紐づく値
- 子セレクタ・擬似クラス・状態違い・メディア/コンテナクエリは、CSS Nesting（`&`）で親ブロックの内側に書く。

## 日時

- 「瞬間」（番組の開始・終了時刻など）は epoch ミリ秒（number）で受け取り、`client/lib/datetime.ts` の関数で整形・比較する。URL 状態（`?d=` のタイムスタンプ等）も epoch ms のままにする。
- 「日（カレンダー日）」を前後させる入出力（日付ピッカー等）の型は `Temporal.ZonedDateTime` にする。`Temporal.PlainDate` は使わない。理由: TZ を落とし、epoch ms との変換が曖昧になる。
- 曜日・月名などロケール依存の表記は `Intl`（`Temporal.*.toLocaleString({ weekday: "short" })` 等）に委ねる。手書きの曜日配列は作らない。ロケールは `client/locales/i18n.ts` の `locale` を渡す。

## TDD

- 実装は TDD で進める。失敗するテストで仕様（props の出し分け・状態分岐・境界条件）を固定してから実装する。
- 既存コードの修正も、失敗するテストで再現してから直す。
