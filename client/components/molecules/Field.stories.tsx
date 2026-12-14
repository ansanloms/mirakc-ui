import type { Meta, StoryObj } from "@storybook/react-vite";
import Input from "../atoms/Input.tsx";
import Select from "../atoms/Select.tsx";
import Field from "./Field.tsx";

const meta = {
  title: "molecules/Field",
  component: Field,
  decorators: [
    (Story) => (
      <div style={{ padding: 24, maxWidth: 400 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: "Webhook URL",
    children: (control) => <Input {...control} placeholder="https://" />,
  },
};

export const WithHint: Story = {
  args: {
    label: "Webhook URL",
    hint: "Discord のチャンネル設定で作った Webhook の URL。",
    children: (control) => <Input {...control} mono placeholder="https://discord.com/api/..." />,
  },
};

export const WithError: Story = {
  args: {
    label: "Webhook URL",
    hint: "この補足はエラーがあると出ない。",
    error: "URL の形式が正しくない。",
    children: (control) => <Input {...control} mono defaultValue="not a url" />,
  },
};

export const WithSelect: Story = {
  args: {
    label: "取得元",
    hint: "コメントの取得元を選ぶ。",
    children: (control) => (
      <Select {...control}>
        <option value="nicolive">ニコニコ生放送</option>
        <option value="nxjikkyo">NX-Jikkyo</option>
      </Select>
    ),
  },
};
