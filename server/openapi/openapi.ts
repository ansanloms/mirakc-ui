import { generateSpecs, resolver } from "hono-openapi";
import { createApp } from "../app.ts";
import { enumQualitySchema, enumRawSchema } from "../lib/schemas/transcode.ts";

type Schemas = NonNullable<
  NonNullable<
    NonNullable<NonNullable<Parameters<typeof generateSpecs>[1]>["documentation"]>["components"]
  >["schemas"]
>;

// route から辿れない schema (transcode の query が $ref で指す列挙) は、先に解いて渡す。
async function extraSchemas() {
  let schemas: Schemas = {};
  for (const schema of [enumQualitySchema, enumRawSchema]) {
    const resolved = await resolver(schema).toOpenAPISchema(undefined, "output");
    schemas = { ...schemas, ...resolved.components?.schemas };
  }
  return schemas;
}

// app の route から OpenAPI の定義を作る。
export async function generateDefinition(app: ReturnType<typeof createApp>) {
  return generateSpecs(app, {
    // validator が足す 400 は使わない。400 は route ごとに { error } の形で書く。
    defaultValidationErrorResponse: false,
    documentation: {
      openapi: "3.2.1",
      info: {
        title: "mirakc-ui internal API",
        version: "0.0.1",
        description: [
          "mirakc-ui のアプリサーバ (Hono) が提供する内部 API である。mirakc のプロキシとは別に、mirakc-ui 自身が永続化する設定系データ (キーワード録画ルール・通知設定・実況コメント設定) の CRUD と、ストリーム配信 (実況コメントの中継・トランスコード) を扱う。",
          "",
          "- キーワード自動録画ルールの CRUD。",
          "- ntfy・Discord への録画イベント通知の設定とテスト送信。",
          "- 実況コメントの取得元ごとのチャンネル割り当ての設定。",
          "- 実況コメントの取得元からの SSE 中継。",
          "- ライブ視聴のトランスコードストリーム配信。",
          "",
          "LAN 内の個人用アプリを前提とするため認証は設けない。mirakc 本体へのプロキシ (`/api/mirakc`) と mirakc 由来の API は mirakc 自身の OpenAPI で管理し、この文書の対象外とする。",
        ].join("\n"),
      },
      servers: [
        {
          url: "/",
          description: "mirakc-ui のアプリサーバ (Hono) が提供する内部 API。",
        },
      ],
      security: [],
      tags: [
        { name: "keyword-rules", description: "キーワード自動録画ルールの管理。" },
        {
          name: "notification-settings",
          description: "ntfy/Discord への録画イベント通知の設定。",
        },
        {
          name: "live-comment-settings",
          description: "実況コメントの取得元ごとのチャンネル割り当ての設定。",
        },
        { name: "comments", description: "実況コメントの取得元からの SSE 中継。" },
        { name: "transcode", description: "ライブ視聴のトランスコードストリーム配信。" },
      ],
      components: { schemas: await extraSchemas() },
    },
  });
}

// handler を呼ばない用途へ渡す偽物。呼ばれたら例外を投げる。
const unused = () => {
  throw new Error("使わない。");
};

// 定義の生成に使う app を組む。handler は呼ばれないので、deps は偽物でよい。
export function createDefinitionApp() {
  return createApp({
    mirakcProxy: {},
    keywordRules: { list: unused, add: unused, update: unused, remove: unused },
    notificationSettings: { get: unused, set: unused },
    notificationTestSender: { sendTestNtfy: unused, sendTestDiscord: unused },
    liveCommentSettings: { list: unused, add: unused, update: unused, remove: unused },
    comments: { mirakcApiUrl: undefined, sources: [] },
    transcode: { mirakcApiUrl: undefined },
  });
}
