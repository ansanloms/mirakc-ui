import { Link, type LinkProps } from "@tanstack/react-router";
import styles from "./TabNav.module.css";

type Props = {
  /** `<nav>` の名前 (aria-label)。 */
  label: string;

  /** 切り替える先。 */
  items: { id: string; label: string; linkProps: LinkProps }[];

  /** 選択中の項目の id。 */
  current: string;
};

/** リンクで画面を切り替えるタブ。選択中の項目に下線が付く。 */
export default function TabNav({ label, items, current }: Props) {
  return (
    <nav className={styles.nav} aria-label={label}>
      {items.map((item) => (
        <Link
          key={item.id}
          {...item.linkProps}
          activeOptions={{ exact: true, includeSearch: false }}
          className={styles.item}
          aria-current={item.id === current ? "page" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
