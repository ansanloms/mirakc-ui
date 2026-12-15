import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";
import AppShell from "./AppShell.tsx";
import ProgramTemplate from "./Program.tsx";
import SettingsTemplate from "./Settings.tsx";
import WatchTemplate from "./Watch.tsx";
import KeywordRulesTemplate from "./KeywordRules.tsx";
import Toast from "../molecules/Toast.tsx";
import settingsMeta from "./Settings.stories.tsx";
import watchMeta from "./Watch.stories.tsx";
import keywordRulesMeta from "./KeywordRules.stories.tsx";
import type { ColorScheme } from "../../lib/color-scheme.ts";
import { withRouter } from "../../lib/storybook.tsx";
import { nowEpochMs, nowZoned } from "../../lib/datetime.ts";
import { samplePrograms, sampleSchedules, sampleServices } from "../../lib/fixtures.ts";

const meta = {
  title: "templates/AppShell",
  component: AppShell,
  parameters: { layout: "fullscreen" },
  decorators: [
    withRouter,
    // 骨組みはビューポートいっぱいに広がるので、Storybook の枠の余白 (1.6rem) を打ち消す。
    (Story) => (
      <div style={{ margin: "-1.6rem" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    current: "settings",
    title: "設定",
  },
} satisfies Meta<typeof AppShell>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 設定の画面を載せた骨組み。幅 390 で下のナビが中身に重ならず、中身が縦にスクロールする。 */
export const Settings: Story = {
  render: (args) => {
    const [scheme, setScheme] = useState<ColorScheme>("auto");
    return (
      <AppShell {...args}>
        <SettingsTemplate
          {...(settingsMeta.args as ComponentProps<typeof SettingsTemplate>)}
          display={{ colorScheme: scheme, onColorSchemeChange: setScheme }}
        />
      </AppShell>
    );
  },
};

/** 番組表を載せた骨組み。ツールバーは中身の枠の中に収まる。 */
export const Program: Story = {
  args: { current: "program", title: "番組表" },
  render: (args) => (
    <AppShell {...args}>
      <ProgramTemplate
        status="ready"
        onRetry={() => {}}
        onNow={() => {}}
        services={sampleServices}
        programs={samplePrograms}
        recordingSchedules={sampleSchedules}
        targetDate={nowZoned()}
        currentEpochMs={nowEpochMs()}
        setTargetDate={() => {}}
        channelType="GR"
        onChangeChannelType={() => {}}
        onSelectProgram={() => {}}
      />
    </AppShell>
  ),
};

const renderWatch: Story["render"] = (args) => (
  <AppShell {...args}>
    <WatchTemplate {...(watchMeta.args as ComponentProps<typeof WatchTemplate>)} />
  </AppShell>
);

/** 視聴を載せた骨組み。幅 390 で中身が縦にスクロールでき、下のナビが中身を隠さない。 */
export const Watch: Story = {
  args: { current: "watch", title: "視聴" },
  render: (args) => (
    <AppShell {...args}>
      <WatchTemplate {...(watchMeta.args as ComponentProps<typeof WatchTemplate>)} />
    </AppShell>
  ),
};

const manyRules = Array.from({ length: 12 }, (_, i) => ({
  id: `rule-${i}`,
  keyword: `キーワード ${i + 1}`,
  channels: [],
  genres: [i % 12],
  enabled: i % 3 !== 0,
  createdAt: 100 - i,
}));

/** 設定の 1 ページ (行が多い状態)。一覧は中身の枠の中でスクロールし、最後の行が下のナビに隠れない。 */
export const KeywordRules: Story = {
  args: { current: "recordings", title: "録画" },
  render: (args) => (
    <AppShell {...args}>
      <KeywordRulesTemplate
        {...(keywordRulesMeta.args as ComponentProps<typeof KeywordRulesTemplate>)}
        rules={manyRules}
      />
    </AppShell>
  ),
};

/** トーストを出した状態。幅 390 では下のナビの上に出る。 */
export const WithToast: Story = {
  args: { current: "recordings", title: "録画" },
  render: (args) => (
    <AppShell {...args}>
      <KeywordRulesTemplate
        {...(keywordRulesMeta.args as ComponentProps<typeof KeywordRulesTemplate>)}
        rules={manyRules}
      />
      <Toast message="保存しました" variant="success" />
    </AppShell>
  ),
};

/** 検索のページ以外の画面に、検索のリンクが付いたヘッダ。 */
export const WithSearchLink: Story = {
  args: { current: "watch", title: "視聴", search: { query: undefined, onQueryChange: () => {} } },
  render: renderWatch,
};

/** 検索のページのヘッダ。幅 390 で戻る・検索欄・設定が 1 行に収まる。 */
export const WithSearchField: Story = {
  args: {
    current: "program",
    title: "番組検索",
    search: { query: "ニュース", onQueryChange: () => {} },
  },
  render: renderWatch,
};
