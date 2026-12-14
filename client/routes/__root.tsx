import {
  createRootRouteWithContext,
  Outlet,
  useLocation,
  useNavigate,
  useSearch,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { SEARCH_HOTKEY, shouldHandleSearchHotkey, useHotkey } from "../hooks/use-hotkey.ts";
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
  const pathname = useLocation().pathname;
  const current = resolveCurrent(pathname);

  // 検索のページにいる間だけ、その ?q= を読む。from で route を指すので、root からでも読める。
  // 検索のページにいなければ undefined。
  const searchPage = useSearch({ from: "/search", shouldThrow: false });
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // 検索のページにいれば検索欄に戻って全選択し、いなければ検索のページへ移る (移った先の検索欄が
  // マウント時にフォーカスを取る)。
  useHotkey(SEARCH_HOTKEY, () => {
    if (!shouldHandleSearchHotkey(document, document.activeElement, inputRef.current)) {
      return;
    }
    if (searchPage === undefined) {
      void navigate({ to: "/search" });
      return;
    }
    inputRef.current?.focus();
    inputRef.current?.select();
  });

  return (
    <AppShell
      current={current}
      title={searchPage === undefined ? titleOf(current) : t("search.title")}
      search={{
        query: searchPage === undefined ? undefined : (searchPage.q ?? ""),
        onQueryChange: (q) =>
          void navigate({
            to: "/search",
            search: (prev) => ({ ...prev, q: q || undefined, program: undefined }),
            replace: true,
          }),
        inputRef,
      }}
    >
      <Outlet />
    </AppShell>
  );
}
