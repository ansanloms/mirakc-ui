import { userEvent, within } from "storybook/test";
import { t } from "../../locales/i18n.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import KeywordRulesTemplate from "./KeywordRules.tsx";
import { sampleChannelGroups, samplePrograms, sampleServices } from "../../lib/fixtures.ts";
import { nowEpochMs } from "../../lib/datetime.ts";
import RuleFormModal from "../organisms/KeywordRules/RuleFormModal.tsx";
import { buildUpcoming } from "../../lib/keyword-preview.ts";
import { withContentFrame, withRouter } from "../../lib/storybook.tsx";

const upcoming = buildUpcoming(samplePrograms, sampleServices, nowEpochMs());

const meta = {
  title: "templates/KeywordRules",
  component: KeywordRulesTemplate,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame, withRouter],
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
  },
} satisfies Meta<typeof KeywordRulesTemplate>;

export default meta;

type Story = StoryObj<typeof meta>;

/** canvas: Keywords */
export const Default: Story = {};

/** ルール未登録の空状態。canvas: KeywordsEmpty */
export const Empty: Story = { args: { rules: [] } };

/** 一覧の読み込み中。見出しは出し、一覧が骨組みになる。canvas: KeywordsLoading */
export const Loading: Story = {
  args: {
    status: "loading",
    rules: undefined,
    services: undefined,
    channels: undefined,
    programs: undefined,
  },
};

/** 取得の失敗。「再試行」を出す。canvas: KeywordsError */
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

/** 先頭の行の削除を押して、確認のダイアログを開いたところ。 */
export const RemoveConfirm: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getAllByLabelText(t("keyword.card.remove"))[0]);
  },
};

/** 確定を押して、結果を待っているところ。両方のボタンが無効になる。 */
export const RemovePending: Story = {
  args: { onRemove: () => new Promise(() => {}) },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getAllByLabelText(t("keyword.card.remove"))[0]);
    await userEvent.click(
      within(within(canvasElement).getByRole("dialog")).getByRole("button", {
        name: t("keyword.card.remove"),
      }),
    );
  },
};

/** 新規登録のダイアログを開いたところ。route が子ルートとして一覧の上に重ねる。canvas: RuleForm */
export const RuleFormOpen: Story = {
  render: (args) => (
    <KeywordRulesTemplate {...args}>
      <RuleFormModal
        open
        channels={sampleChannelGroups}
        upcoming={upcoming}
        onSave={() => {}}
        onClose={() => {}}
      />
    </KeywordRulesTemplate>
  ),
};
