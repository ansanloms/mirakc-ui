import type { Meta, StoryObj } from "@storybook/react-vite";
import { withRouter } from "../../lib/storybook.tsx";
import AppHeader from "./AppHeader.tsx";

const meta = {
  title: "organisms/AppHeader",
  component: AppHeader,
  parameters: { layout: "fullscreen" },
  decorators: [withRouter],
  args: {
    current: "program",
    title: "番組表",
  },
} satisfies Meta<typeof AppHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 番組表が選択中。モバイルでは左に画面の名前が出て、入口は下のナビに移る。 */
export const Program: Story = {};

export const Watch: Story = { args: { current: "watch", title: "視聴" } };

export const Recordings: Story = { args: { current: "recordings", title: "録画" } };

/** 設定の配下。右端の設定ボタンが選択中の見た目になる。 */
export const Settings: Story = { args: { current: "settings", title: "設定" } };

/** どの入口にも当たらない画面。 */
export const None: Story = { args: { current: null, title: "mirakc-ui" } };

/** 検索のページ以外。設定の左に、検索のページへのリンクが出る (モバイルではアイコンだけ)。 */
export const SearchLink: Story = {
  args: { search: { query: undefined, onQueryChange: () => {} } },
};

/** 検索のページ。設定の左に検索欄が出る。モバイルでは画面の名前の代わりに、戻るリンクと検索欄が並ぶ。 */
export const SearchFieldEmpty: Story = {
  args: {
    current: "program",
    title: "番組検索",
    search: { query: "", onQueryChange: () => {} },
  },
};

/** 検索のページで、検索語が入っている。 */
export const SearchFieldWithQuery: Story = {
  args: {
    current: "program",
    title: "番組検索",
    search: { query: "ニュース", onQueryChange: () => {} },
  },
};
