import { createRootRouteWithContext, Outlet, useLocation } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { t } from "../locales/i18n.ts";
import AppShell from "../components/templates/AppShell.tsx";
import { type AppCurrent, resolveCurrent } from "../components/organisms/app-nav.ts";

export interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
});

/** 今いる画面の名前。モバイルのヘッダに出す。 */
function titleOf(current: AppCurrent): string {
  switch (current) {
    case "program":
      return t("nav.program");
    case "watch":
      return t("nav.watch");
    case "recordings":
      return t("nav.recordings");
    case "settings":
      return t("nav.settings");
    default:
      return t("index.title");
  }
}

function RootComponent() {
  const current = resolveCurrent(useLocation().pathname);

  return (
    <AppShell current={current} title={titleOf(current)}>
      <Outlet />
    </AppShell>
  );
}
