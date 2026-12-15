import type { Meta, StoryObj } from "@storybook/react-vite";
import SearchField from "./SearchField.tsx";

const meta = {
  title: "molecules/SearchField",
  component: SearchField,
  decorators: [
    (Story) => (
      <div style={{ display: "flex", padding: 24 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    query: "",
    onQueryChange: () => {},
    label: "番組を検索",
  },
} satisfies Meta<typeof SearchField>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 入力前。placeholder が出る。 */
export const Empty: Story = {};

/** 検索語が入っている。 */
export const WithQuery: Story = { args: { query: "ニュース" } };

/** 検索語が欄より長い。欄からはみ出さず、中で切れる。 */
export const LongQuery: Story = {
  args: { query: "【新】連続ドラマ「よあけの街で君を待つ」第12話 最終回スペシャル 拡大 90 分" },
};

/** 開いたときにフォーカスが入っている。 */
export const AutoFocus: Story = { args: { autoFocus: true } };
