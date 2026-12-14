import type { Meta, StoryObj } from "@storybook/react-vite";
import Badge from "../atoms/Badge.tsx";
import IconButton from "../atoms/IconButton.tsx";
import ToggleSwitch from "../atoms/ToggleSwitch.tsx";
import List from "./List.tsx";
import ListRow from "./ListRow.tsx";

const meta = {
  title: "molecules/List",
  component: List,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof List>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: null, label: "キーワード" },
  render: (args) => (
    <List {...args}>
      <ListRow
        leading={<ToggleSwitch checked label="有効" onToggle={() => {}} />}
        title="サッカー"
        caption="6/1 〜 6/30・NHK総合・スポーツ・今後7日間 4件"
        trailing={
          <>
            <IconButton icon="pencil" label="編集" />
            <IconButton icon="trash-2" label="削除" danger />
          </>
        }
      />
      <ListRow
        leading={<ToggleSwitch checked={false} label="無効" onToggle={() => {}} />}
        title="ドラマ"
        caption="すべてのチャンネル・停止中"
        trailing={
          <>
            <IconButton icon="pencil" label="編集" />
            <IconButton icon="trash-2" label="削除" danger />
          </>
        }
      />
      <ListRow title="題だけの行" trailing={<Badge>任意</Badge>} />
    </List>
  ),
};

/** 長い補足は折り返し、題も途中で折り返す。 */
export const LongCaption: Story = {
  args: { children: null },
  render: () => (
    <List>
      <ListRow
        title="とても長いキーワードとても長いキーワードとても長いキーワードとても長いキーワード"
        caption="6/1 〜 6/30・NHK総合 ほか 3・ニュース・スポーツ・ドラマ・アニメ・今後7日間 12件"
        trailing={<IconButton icon="pencil" label="編集" />}
      />
    </List>
  ),
};
