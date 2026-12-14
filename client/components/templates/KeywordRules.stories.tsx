import type { Meta, StoryObj } from "@storybook/react-vite";
import KeywordRulesTemplate from "./KeywordRules.tsx";
import { sampleChannelGroups, samplePrograms, sampleServices } from "../../lib/fixtures.ts";
import { nowEpochMs } from "../../lib/datetime.ts";

const meta = {
  title: "templates/KeywordRules",
  component: KeywordRulesTemplate,
  parameters: { layout: "fullscreen" },
  args: {
    status: "ready",
    onRetry: () => {},
    rules: [
      {
        id: "a",
        keyword: "ニュース",
        channels: [],
        genres: [0],
        enabled: true,
        createdAt: 3,
      },
      {
        id: "b",
        keyword: "サッカー",
        channels: ["25", "27"],
        genres: [],
        enabled: true,
        createdAt: 2,
      },
      {
        id: "c",
        keyword: "ドラマ",
        from: "2026-06-01",
        to: "2026-06-30",
        channels: [],
        genres: [3],
        enabled: false,
        createdAt: 1,
      },
    ],
    services: sampleServices,
    channels: sampleChannelGroups,
    programs: samplePrograms,
    currentEpochMs: nowEpochMs(),
    onAdd: () => {},
    onEdit: () => {},
    onToggle: () => Promise.resolve(),
    onRemove: () => Promise.resolve(),
    onBackToSettings: () => {},
    onOpenWatch: () => {},
    onBack: () => {},
  },
} satisfies Meta<typeof KeywordRulesTemplate>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** ルール未登録の空状態。 */
export const Empty: Story = { args: { rules: [] } };

/** 一覧の読み込み中。見出しは出し、一覧が骨組みになる。 */
export const Loading: Story = {
  args: {
    status: "loading",
    rules: undefined,
    services: undefined,
    channels: undefined,
    programs: undefined,
  },
};

/** 取得の失敗。「再試行」を出す。 */
export const Error: Story = {
  args: {
    status: "error",
    rules: undefined,
    services: undefined,
    channels: undefined,
    programs: undefined,
  },
};

/** 追加・更新・削除の処理中。 */
export const Busy: Story = { args: { busy: true } };
