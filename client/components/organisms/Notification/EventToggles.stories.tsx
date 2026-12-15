import type { Meta, StoryObj } from "@storybook/react-vite";
import EventToggles from "./EventToggles.tsx";

const meta = {
  title: "organisms/Notification/EventToggles",
  component: EventToggles,
  args: {
    values: {
      onSchedule: true,
      onStart: true,
      onEnd: true,
      onFail: true,
      onRemove: false,
    },
    onToggle: () => {},
  },
} satisfies Meta<typeof EventToggles>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** すべてオフ (案内文表示)。 */
export const AllOff: Story = {
  args: {
    values: {
      onSchedule: false,
      onStart: false,
      onEnd: false,
      onFail: false,
      onRemove: false,
    },
  },
};

/** 保存済みの URL が空。スイッチは無効で、注記を出す。 */
export const UrlMissing: Story = {
  args: {
    urlMissing: true,
    values: {
      onSchedule: false,
      onStart: false,
      onEnd: false,
      onFail: false,
      onRemove: false,
    },
  },
};

/** スイッチの保存中。 */
export const Saving: Story = { args: { disabled: true } };
