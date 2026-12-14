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
- 分岐（props による出し分け・空状態・状態バッジ等）を持つコンポーネントは、その分岐を通るテストを書く。
- client のテストは Vitest で、server のテストは `node --test` で走らせる。理由: `.module.css`・`.svg?react` は Vite の変換パイプラインが解決する。
- `@vitejs/plugin-react` は付けない。理由: Vite のバージョン不整合で使えない。JSX 変換は Vitest 既定のトランスフォーマ（oxc）に任せる。

## 外部依存は props で注入する

- 外部依存に当たるものはすべて props 等で注入できるようにする。対象は次のとおり。
  - 副作用を持つライブラリ（`mpegts.js`・`aribb24.js`）
  - 現在時刻
  - 画面幅・メディアクエリ判定
  - `fetch` やストリーム供給（実況コメント等）
  - ルーティング（`Link` 等）と翻訳（`t`）
- データ取得（API 呼び出し）は route 側で行い、props で渡す。

## SVG

- アイコンは `atoms/Icon` で描く。絵柄は `lucide-react` から取り、使う名前を `atoms/icons.ts` に足す。
- Lucide に無い絵柄は `client/assets/images/` に `*.svg` として置き、import して使う。`<svg>` をインラインで書かない。

## CSS

- 絶対値のサイズは `rem` を使い、0.4 単位に揃える。
- `font-size` は、0.4 へ揃えるとタイプスケールの別々の段が同じ値になる場合に限り、区別を保てる値にしてよい。
- `px` を使ってよいのは次の値に限る。
  - ボーダー・区切り線・輪郭 (`box-shadow` で描く枠を含む) の線の太さ
  - 影とぼかし (`box-shadow`・`text-shadow` のずれとぼかし、`blur()`)
  - 画像・動画の実ピクセルに紐づく値
  - 理由: 線の太さと影は文字サイズに連動させる値ではなく、0.4 刻みでは 1px・2px を表せないため。
- 画面幅の分岐は `client/assets/styles/media.css` の `@custom-media` (`--mobile`・`--tablet`・`--pc`) で書く。使う `*.module.css` の先頭で `@import` する。書き忘れるとビルドが失敗する。
- 子セレクタ・擬似クラス・状態違い・メディアクエリは、CSS Nesting（`&`）で親ブロックの内側に書く。

## 日時

- 「瞬間」（番組の開始・終了時刻など）は epoch ミリ秒の number で受け取り、`client/lib/datetime.ts` の関数で整形・比較する。URL 状態（`?d=` のタイムスタンプ等）も epoch ms のままにする。
- 「日（カレンダー日）」を前後させる、日付ピッカー等の入出力の型は `Temporal.ZonedDateTime` にする。`Temporal.PlainDate` は使わない。理由: `Temporal.PlainDate` は TZ を持たず、epoch ms との変換が曖昧になる。
- 曜日・月名などロケール依存の表記は `Intl`（`Temporal.*.toLocaleString({ weekday: "short" })` 等）に委ねる。手書きの曜日配列は作らない。ロケールは `client/locales/i18n.ts` の `locale` を渡す。
