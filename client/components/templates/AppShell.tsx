import type { ComponentProps, ReactNode } from "react";
import AppHeader from "../organisms/AppHeader.tsx";
import BottomNav from "../organisms/BottomNav.tsx";
import type { AppCurrent } from "../organisms/app-nav.ts";
import styles from "./AppShell.module.css";

type Props = {
  /** 今いる画面。 */
  current: AppCurrent;

  /** 今の画面の名前。モバイルのヘッダに出す。 */
  title: string;

  /** 検索の入口。`AppHeader` の `search` へそのまま渡す。 */
  search?: ComponentProps<typeof AppHeader>["search"];

  /** 画面の中身。 */
  children?: ReactNode;
};

/**
 * 全画面に共通の骨組み。高さはビューポートに固定し、ヘッダと下のナビは動かさない。
 * 中身の枠はスクロールせず、はみ出す分は各画面が自分の中でスクロールする。
 */
export default function AppShell(props: Props) {
  return (
    <div className={styles.shell}>
      <AppHeader current={props.current} title={props.title} search={props.search} />
      <div className={styles.content}>{props.children}</div>
      <BottomNav current={props.current} />
    </div>
  );
}
