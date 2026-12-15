import type { Ref } from "react";
import { Link } from "@tanstack/react-router";
import { t } from "../../locales/i18n.ts";
import Icon from "../atoms/Icon.tsx";
import { iconButtonClassName } from "../atoms/iconButtonClassName.ts";
import SearchField from "../molecules/SearchField.tsx";
import { type AppCurrent, appNavItems } from "./app-nav.ts";
import styles from "./AppHeader.module.css";

type Props = {
  /** 今いる画面。選択中の見た目にする。 */
  current: AppCurrent;

  /** 今の画面の名前。モバイルで左に出す。 */
  title: string;

  /**
   * 検索の入口。渡さなければ出さない。query が undefined (検索のページ以外) なら検索のページへの
   * リンク、文字列 (検索のページ) なら検索欄を、設定のボタンの左に出す。
   */
  search?: {
    /** 検索語 (URL の ?q=)。検索のページでは文字列 (無ければ空)、それ以外では undefined。 */
    query: string | undefined;

    /** 検索語を更新する。 */
    onQueryChange: (query: string) => void;

    /** 検索欄の ref。ホットキーでフォーカスと全選択をするために渡す。 */
    inputRef?: Ref<HTMLInputElement>;
  };
};

/**
 * 全画面に共通のヘッダ。PC・タブレットは画面への入口を並べ、モバイルは今の画面の名前を出す
 * (入口は下のナビ `BottomNav` が持つ)。設定は右端のアイコンだけの入口。検索は設定の左に置く。
 * 検索のページのモバイルは、画面の名前の代わりに戻るリンクと検索欄を出す。
 */
export default function AppHeader(props: Props) {
  const search = props.search;
  const searching = search?.query !== undefined;

  return (
    <header className={styles.header}>
      <h1 className={`${styles.title} ${searching ? styles.titleHidden : ""}`}>{props.title}</h1>
      <nav className={styles.nav} aria-label={t("nav.label")}>
        {appNavItems.map((item) => (
          <Link
            key={item.id}
            {...item.linkProps}
            className={styles.item}
            aria-current={props.current === item.id ? "page" : undefined}
          >
            <Icon name={item.icon} size={16} />
            {item.label()}
          </Link>
        ))}
      </nav>
      {search !== undefined &&
        (search.query === undefined ? (
          <Link
            to="/search"
            activeOptions={{ exact: true }}
            className={styles.searchLink}
            aria-label={t("search.label")}
          >
            <Icon name="search" size={16} />
            <span className={styles.searchLabel}>{t("search.label")}</span>
          </Link>
        ) : (
          <>
            <Link
              to="/"
              activeOptions={{ exact: true }}
              className={styles.back}
              aria-label={t("search.back")}
            >
              <Icon name="chevron-left" size={20} />
            </Link>
            <SearchField
              query={search.query}
              onQueryChange={search.onQueryChange}
              label={t("search.label")}
              inputRef={search.inputRef}
              autoFocus
            />
          </>
        ))}
      <Link
        to="/settings"
        className={iconButtonClassName({ className: styles.settings })}
        aria-label={t("nav.settings")}
        aria-current={props.current === "settings" ? "page" : undefined}
      >
        <Icon name="settings" size={20} />
      </Link>
    </header>
  );
}
