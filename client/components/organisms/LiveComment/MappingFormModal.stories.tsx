import type { Meta, StoryObj } from "@storybook/react-vite";
import MappingFormModal from "./MappingFormModal.tsx";
import { sampleChannelGroups } from "../../../lib/fixtures.ts";

const meta = {
  title: "organisms/LiveComment/MappingFormModal",
  component: MappingFormModal,
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    channels: sampleChannelGroups,
    onSave: () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof MappingFormModal>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 新規登録。 */
export const New: Story = {};

/** 既存割り当ての編集。 */
export const Edit: Story = {
  args: {
    initial: {
      id: "a",
      channel: "27",
      source: "nicolive",
      channelId: "ch2646436",
      enabled: true,
      createdAt: 0,
    },
  },
};

/** 形式が不正な ID。 */
export const InvalidId: Story = {
  args: {
    initial: {
      id: "a",
      channel: "27",
      source: "nicolive",
      channelId: "jk9",
      enabled: true,
      createdAt: 0,
    },
  },
};

/** 保存に失敗した。フッタの上にエラーを出す。 */
export const SaveError: Story = {
  args: {
    error: "保存できませんでした",
    initial: {
      id: "a",
      channel: "27",
      source: "nx-jikkyo",
      channelId: "jk1",
      enabled: true,
      createdAt: 0,
    },
  },
};

/** 保存処理中。保存を押せない。 */
export const Busy: Story = {
  args: {
    busy: true,
    initial: {
      id: "a",
      channel: "27",
      source: "nx-jikkyo",
      channelId: "jk1",
      enabled: true,
      createdAt: 0,
    },
  },
};
