import type { Preview } from "@storybook/react-vite";

// SPA と同じグローバル CSS (CSS 変数 + light-dark トークン)。
import "../client/assets/styles/palette.css";
import "../client/assets/styles/general.css";

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    layout: "fullscreen",
    // 設計の画面幅 (モバイル・タブレット・PC)。モバイル分岐の @custom-media に合わせた代表幅。
    viewport: {
      options: {
        mobile: {
          name: "Mobile (390)",
          styles: { width: "390px", height: "844px" },
          type: "mobile",
        },
        tablet: {
          name: "Tablet (820)",
          styles: { width: "820px", height: "1180px" },
          type: "tablet",
        },
        pc: { name: "PC (1440)", styles: { width: "1440px", height: "900px" }, type: "desktop" },
      },
    },
  },
  globalTypes: {
    theme: {
      description: "配色テーマ",
      defaultValue: "light",
      toolbar: {
        title: "テーマ",
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, context) => {
      // ラッパーに color-scheme を当てると、配下の light-dark() がそのテーマで
      // 解決される。アプリ本体が documentElement に当てているのと同じ仕組み。
      const theme = (context.globals.theme as string) ?? "light";
      return (
        <div
          style={{
            // モバイル分岐は @media (--mobile) で効く。SB iframe の幅に応じて切り替わる。
            colorScheme: theme,
            background: "var(--color-bg)",
            color: "var(--color-text)",
            minHeight: "100vh",
            padding: "1.6rem",
          }}
        >
          <Story />
        </div>
      );
    },
  ],
};

export default preview;
