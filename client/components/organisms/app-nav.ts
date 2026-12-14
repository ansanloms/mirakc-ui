import type { LinkProps } from "@tanstack/react-router";
import { DEFAULT_CHANNEL_TYPE } from "../../lib/service.ts";
import { t } from "../../locales/i18n.ts";
import type { IconName } from "../atoms/icons.ts";

/** ヘッダ (PC・タブレット) と下のナビ (モバイル) が共有する、画面の入口。 */
export type AppNavId = "program" | "watch" | "recordings";

/** 今いる画面。設定はヘッダの右端のボタンが指す。どれでもなければ null。 */
export type AppCurrent = AppNavId | "settings" | null;

type AppNavItem = {
  id: AppNavId;
  icon: IconName;
  label: () => string;
  linkProps: LinkProps;
};

export const appNavItems: readonly AppNavItem[] = [
  {
    id: "program",
    icon: "table-2",
    label: () => t("nav.program"),
    linkProps: { to: "/program/$channelType", params: { channelType: DEFAULT_CHANNEL_TYPE } },
  },
  {
    id: "watch",
    icon: "tv",
    label: () => t("nav.watch"),
    linkProps: { to: "/watch" },
  },
  {
    id: "recordings",
    icon: "circle-dot",
    label: () => t("nav.recordings"),
    linkProps: { to: "/recordings" },
  },
];

/** パスの先頭の区間から、今いる画面を決める。検索 (/search) は番組表の一部として扱う。 */
export function resolveCurrent(pathname: string): AppCurrent {
  const head = pathname.split("/")[1];
  if (head === "search") {
    return "program";
  }
  if (head === "program" || head === "watch" || head === "recordings" || head === "settings") {
    return head;
  }
  return null;
}
