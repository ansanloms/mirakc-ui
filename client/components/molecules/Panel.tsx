import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import IconButton from "../atoms/IconButton.tsx";
import { useModalDialog } from "../../hooks/use-modal-dialog.ts";
import { t } from "../../locales/i18n.ts";
import styles from "./Panel.module.css";

type Props = {
  /** 表示状況。 */
  open: boolean;

  /**
   * 利用者の操作 (Esc・閉じるボタン。シートは幕も) で閉じようとしたときに呼ぶ。
   * 実際に閉じるのは親が `open` を false にしたとき。
   */
  onClose: () => void;

  /** 名前 (`aria-label`)。 */
  label: string;

  /** true で幕つきのシート (`<dialog>`)、false で背後を操作できるパネル (`<aside>`)。 */
  modal: boolean;

  /** 頭の左側に置く中身。右端に閉じるボタンが付く。 */
  header: ReactNode;

  /** 本体。縦にあふれたら本体だけがスクロールする。 */
  children?: ReactNode;

  /** 変わるたびに、パネルのときフォーカスをパネルへ移す。 */
  focusKey?: string | number;
};

/**
 * 詳細を出す部品。広い画面は親の flex の行の右の列になるパネルで、背後を操作できる。
 * 狭い画面は画面の下から出るシートで、native `<dialog>` に任せてモーダルになる。
 * 切り替えは画面幅で決まるので、呼び出し側が `modal` で渡す。
 */
export default function Panel(props: Props) {
  const content = (
    <>
      <header className={styles.head}>
        <div className={styles.header}>{props.header}</div>
        <IconButton icon="x" label={t("common.close")} onClick={props.onClose} />
      </header>
      <div className={styles.body}>{props.children}</div>
    </>
  );

  return props.modal ? <Sheet {...props}>{content}</Sheet> : <Aside {...props}>{content}</Aside>;
}

function Sheet(props: Props & { children: ReactNode }) {
  const dialog = useModalDialog({ open: props.open, onClose: props.onClose });
  return (
    <dialog ref={dialog.ref} className={styles.sheet} aria-label={props.label} {...dialog.handlers}>
      <div className={styles.frame}>{props.children}</div>
    </dialog>
  );
}

function Aside(props: Props & { children: ReactNode }) {
  const { open, focusKey } = props;
  const asideRef = useRef<HTMLElement>(null);

  // 監視の effect を親の再描画で付け直さないよう、最新の onClose は ref で持つ。
  const onCloseRef = useRef(props.onClose);
  onCloseRef.current = props.onClose;

  // フォーカスをパネルへ移す直前の、パネルの外の要素 (閉じたとき戻す先)。
  const returnRef = useRef<Element | null>(null);

  // Esc。他の重なり (開いている dialog の中・文書にあるメニュー) があるときは、その重なりに任せる。
  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      if (
        document.activeElement?.closest("dialog[open]") ||
        document.querySelector('[role="menu"]')
      ) {
        return;
      }
      event.preventDefault();
      onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // 開いたとき、と中身が入れ替わったときに、フォーカスをパネルへ移す。
  // 移す直前にパネルの外にあった要素を、閉じたとき戻す先として覚え直す。
  useEffect(() => {
    const aside = asideRef.current;
    if (!open || !aside) {
      return;
    }
    const active = document.activeElement;
    if (!active || !aside.contains(active)) {
      returnRef.current = active;
    }
    aside.focus({ preventScroll: true });
  }, [open, focusKey]);

  // 本当に閉じたとき (パネルが DOM から外れたとき) だけ、フォーカスが行き場を失っていれば元の要素へ戻す。
  // パネルが出たままの cleanup (StrictMode の二重実行) では何もしない。
  useEffect(() => {
    const aside = asideRef.current;
    if (!open || !aside) {
      return;
    }
    return () => {
      // StrictMode の再実行は ref を外すので、ref ではなく effect 時点の要素で判定する。
      if (aside.isConnected) {
        return;
      }
      const target = returnRef.current;
      returnRef.current = null;
      if (!target?.isConnected || target === document.body) {
        return;
      }
      const active = document.activeElement;
      if (!active || active === document.body) {
        (target as HTMLElement).focus?.();
      }
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <aside ref={asideRef} className={styles.panel} aria-label={props.label} tabIndex={-1}>
      <div className={styles.frame}>{props.children}</div>
    </aside>
  );
}
