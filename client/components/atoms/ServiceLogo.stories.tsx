import type { Meta, StoryObj } from "@storybook/react-vite";
import ServiceLogo from "./ServiceLogo.tsx";
import { sampleServices } from "../../lib/fixtures.ts";

const meta = {
  title: "atoms/ServiceLogo",
  component: ServiceLogo,
  args: { service: sampleServices[0] },
} satisfies Meta<typeof ServiceLogo>;

export default meta;

type Story = StoryObj<typeof meta>;

/** ロゴなし (hasLogoData: false)。何も描画しない。 */
export const NoLogo: Story = {};

/**
 * ロゴあり。Storybook に mirakc の API は無いので画像の取得に失敗し、
 * 結果として何も描画しない (読み込み失敗時の挙動の確認を兼ねる)。
 */
export const WithLogo: Story = {
  args: { service: { ...sampleServices[0], hasLogoData: true } },
};
