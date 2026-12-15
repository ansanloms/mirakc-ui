import { useEffect, useRef } from "react";
import type { Decorator } from "@storybook/react-vite";
import { RouterProvider } from "@tanstack/react-router";
import { createAppMemoryRouter } from "./memory-router.tsx";

/**
 * TanStack Router の `<Link>` / `useNavigate` を使うコンポーネントの story 用
 * デコレータ。最小の memory router を組んで RouterProvider を供給する。
 * router の構築は test-router.tsx と共有の `createAppMemoryRouter` を使う。
 */
export const withRouter: Decorator = (Story) => {
  const router = createAppMemoryRouter(() => <Story />);
  return <RouterProvider router={router as any} />;
};

/**
 * template の story 用デコレータ。root の骨組みの中身の枠 (縦の flex で、高さはビューポートに
 * 固定) だけを再現する。ヘッダと下のナビは含まない (`AppShell` の story が並べる)。
 */
export const withContentFrame: Decorator = (Story) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      height: "calc(100dvh - 3.2rem)",
      minHeight: 0,
      overflow: "hidden",
    }}
  >
    <Story />
  </div>
);

/** 局ロゴの要求 URL (`serviceLogoUrl`) の形。 */
const LOGO_URL = /^\/api\/mirakc\/services\/(\d+)\/logo$/;

/** 72x36 の無地の色 + 文字の SVG を data URL にしたもの。実際のロゴ画像と同じ比にする。 */
function demoLogoDataUrl(id: string): string {
  const hue = Number(id) % 360;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="36" viewBox="0 0 72 36">` +
    `<rect width="72" height="36" fill="hsl(${hue} 55% 45%)"/>` +
    `<text x="36" y="24" font-size="16" font-weight="700" text-anchor="middle" fill="#fff">LOGO</text>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * 局ロゴの story 用デコレータ。Storybook には mirakc の API が無いので、局ロゴの要求
 * (`/api/mirakc/services/<id>/logo`) の img を自作の 72x36 の画像に差し替える。
 * URL に `realLogos` を付けると差し替えず、配信側が返す画像をそのまま使う (見え方の確認用)。
 */
export const withDemoLogos: Decorator = (Story) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (root === null || new URLSearchParams(location.search).has("realLogos")) {
      return;
    }
    const swap = () => {
      for (const img of root.querySelectorAll("img")) {
        const match = LOGO_URL.exec(img.getAttribute("src") ?? "");
        if (match) {
          img.setAttribute("src", demoLogoDataUrl(match[1]));
        }
      }
    };
    swap();
    const observer = new MutationObserver(swap);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src"],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ display: "contents" }}>
      <Story />
    </div>
  );
};
