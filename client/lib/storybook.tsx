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
