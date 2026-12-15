import type { Meta, StoryObj } from "@storybook/react-vite";
import ChannelBadge from "./ChannelBadge.tsx";
import { sampleServices } from "../../lib/fixtures.ts";
import { withDemoLogos } from "../../lib/storybook.tsx";

const meta = {
  title: "atoms/ChannelBadge",
  component: ChannelBadge,
  args: { service: sampleServices[0], size: "md" },
} satisfies Meta<typeof ChannelBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

const withLogo = { ...sampleServices[0], hasLogoData: true };
const sizes = ["xs", "md", "sm"] as const;

export const Default: Story = {};
export const Small: Story = { args: { size: "sm" } };
export const ExtraSmall: Story = { args: { size: "xs" } };

/** ロゴあり。画像は story が差し替えた自作の 72x36。 */
export const WithLogo: Story = {
  args: { service: withLogo },
  decorators: [withDemoLogos],
};

/** 3 つの大きさ。局番号 (1 桁・3 桁) とロゴを並べ、枠の幅と高さが揃うことを見る。 */
export const Sizes: Story = {
  decorators: [withDemoLogos],
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.6rem" }}>
      {sizes.map((size) => (
        <div key={size} style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}>
          <ChannelBadge service={sampleServices[0]} size={size} />
          <ChannelBadge service={{ ...sampleServices[0], remoteControlKeyId: 161 }} size={size} />
          <ChannelBadge service={withLogo} size={size} />
        </div>
      ))}
    </div>
  ),
};

export const AllChannels: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap" }}>
      {sampleServices.map((service) => (
        <ChannelBadge key={service.id} service={service} size="sm" />
      ))}
    </div>
  ),
};
