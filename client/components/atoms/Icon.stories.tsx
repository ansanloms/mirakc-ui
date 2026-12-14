import type { Meta, StoryObj } from "@storybook/react-vite";
import Icon from "./Icon.tsx";
import { icons, type IconName } from "../../assets/images/icons/index.ts";

const meta = {
  title: "atoms/Icon",
  component: Icon,
  args: { name: "tv", size: 32 },
} satisfies Meta<typeof Icon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Spin: Story = { args: { name: "loader-circle", spin: true } };

export const Gallery: Story = {
  render: () => (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(12rem, 1fr))",
        gap: "1.6rem",
        color: "var(--color-text)",
      }}
    >
      {(Object.keys(icons) as IconName[]).map((name) => (
        <div
          key={name}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.8rem" }}
        >
          <Icon name={name} size={28} />
          <code style={{ fontSize: "1.2rem" }}>{name}</code>
        </div>
      ))}
    </div>
  ),
};
