import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent } from "storybook/test";
import Button from "./Button.tsx";
import { buttonClassName } from "./buttonClassName.ts";

const meta = {
  title: "atoms/Button",
  component: Button,
  args: {
    children: "Button",
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

const row = { display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" } as const;

export const Default: Story = {};

/** 種類 5 つ・sm・アイコンつき・無効を並べる。 */
export const Variants: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 24 }}>
      <div style={row}>
        <Button>default</Button>
        <Button variant="primary">primary</Button>
        <Button variant="danger">danger</Button>
        <Button variant="quiet">quiet</Button>
        <Button variant="quietDanger">quietDanger</Button>
      </div>
      <div style={row}>
        <Button size="sm">default</Button>
        <Button size="sm" variant="primary">
          primary
        </Button>
        <Button size="sm" variant="danger">
          danger
        </Button>
        <Button size="sm" variant="quiet">
          quiet
        </Button>
        <Button size="sm" variant="quietDanger">
          quietDanger
        </Button>
      </div>
      <div style={row}>
        <Button icon="plus">追加</Button>
        <Button variant="primary" icon="check">
          保存
        </Button>
        <Button variant="quiet" icon="plus">
          行を追加
        </Button>
      </div>
      <div style={row}>
        <Button disabled>default</Button>
        <Button variant="primary" disabled>
          primary
        </Button>
        <Button variant="danger" disabled>
          danger
        </Button>
        <Button variant="quiet" disabled>
          quiet
        </Button>
        <Button variant="quietDanger" disabled>
          quietDanger
        </Button>
      </div>
    </div>
  ),
};

/** キーボード (Tab) で移動したときのフォーカスの輪。 */
export const Focused: Story = {
  render: () => (
    <div style={{ ...row, padding: 24 }}>
      <Button>default</Button>
      <Button variant="primary">primary</Button>
    </div>
  ),
  play: async () => {
    await userEvent.tab();
  },
};

/** リンクにボタンの見た目を当てた形。Button と同じ見た目で、下線が出ない。 */
export const AsLink: Story = {
  render: () => (
    <div style={{ ...row, padding: 24 }}>
      <a href="#" className={buttonClassName({ variant: "primary" })}>
        link
      </a>
      <Button variant="primary">button</Button>
    </div>
  ),
};
