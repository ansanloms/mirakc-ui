import type { ReactNode } from "react";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

/**
 * `<Link>` / `useNavigate` を使うコンポーネントを単体で動かすための最小 memory
 * router。`index` を `/` ルートに描画し、アプリの主要パス（/program,
 * /program/$channelType, /watch, /watch/$serviceId, /recordings, /recordings/keywords, /search, /settings）を解決可能にする。テスト（test-router.tsx）と Storybook
 * （storybook.tsx）で共有する。`initialPath` を渡すと、その位置から始める。録画の 2 画面
 * （/recordings, /recordings/keywords）と検索（/search）は `index` を描画するので、そこから始めて画面の中身を確かめられる。アプリ本体の router (Register) とは別インスタンス。
 */
export function createAppMemoryRouter(index: () => ReactNode, initialPath = "/") {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: index,
  });
  const programRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/program",
    component: () => null,
  });
  const programTypeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/program/$channelType",
    component: () => null,
  });
  const watchIndexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/watch",
    component: () => null,
  });
  const recordingsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/recordings",
    component: index,
  });
  const recordingsKeywordsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/recordings/keywords",
    component: index,
  });
  const recordingsKeywordsNewRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/recordings/keywords/new",
    component: () => null,
  });
  const searchRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/search",
    component: index,
  });
  const settingsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/settings",
    component: () => null,
  });
  const watchRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/watch/$serviceId",
    component: () => null,
  });
  const routeTree = rootRoute.addChildren([
    indexRoute,
    programRoute,
    programTypeRoute,
    watchIndexRoute,
    recordingsRoute,
    recordingsKeywordsRoute,
    recordingsKeywordsNewRoute,
    searchRoute,
    settingsRoute,
    watchRoute,
  ]);
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
}
