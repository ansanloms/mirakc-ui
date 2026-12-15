import { userEvent, within } from "storybook/test";
import { t } from "../../../locales/i18n.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import DefaultsButton from "./DefaultsButton.tsx";

const meta = {
  title: "organisms/LiveComment/DefaultsButton",
  component: DefaultsButton,
  args: {
    regions: [{ id: "kanto", label: "関東" }],
    onApply: () => {},
  },
} satisfies Meta<typeof DefaultsButton>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 閉じている。 */
export const Default: Story = {};

/** 開いて、地域を選べる。 */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText(t("liveComment.defaults.button")));
  },
};

/** 複数地域 (将来の拡張イメージ)。開いた状態。 */
export const MultiRegion: Story = {
  play: Open.play,
  args: {
    regions: [
      { id: "kanto", label: "関東" },
      { id: "kansai", label: "関西" },
    ],
  },
};

/** 適用中。開くボタンを押せない。 */
export const Busy: Story = { args: { busy: true } };
