import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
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

  /**
   * パネルの開閉を動かさないか。true なら閉じたとき即座に外す。閉じ始めのたびに呼ぶ。
   * 既定は `prefers-reduced-motion: reduce`、または `matchMedia` が無い環境 (jsdom) のとき true。
   */
  skipMotion?: () => boolean;
};

/**
 * 閉じる動きの長さ (ms)。`Panel.module.css` の `.panel` と `.sheet`、`Dialog.module.css` の `.dialog` の
 * transition (0.18s) と揃える。`Dialog` の `onClosed` もこの長さを待つ。
 */
export const CLOSE_MS = 180;

/** 終わりのイベントが届かない場合に備えた、タイマーの余裕 (ms)。 */
export const CLOSE_MARGIN_MS = 70;

/** 開閉を動かさない環境か。`Dialog` も既定の判定として使う。 */
export function defaultSkipMotion() {
  return (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * 詳細を出す部品。広い画面は親 (`position: relative`) の右端に重なるパネルで、背後を操作できる。
 * 本体の側は `:has(> [data-panel])` で右を空ける。閉じ始めた時点で戻すなら `:not([data-closing])` を
 * 付け (検索・録画)、パネルが外れるまで保つなら付けない (番組表)。
 * 狭い画面は右から出る全高のパネルで幕がつき、native `<dialog>` に任せてモーダルになる。
 * 切り替えは画面幅で決まるので、呼び出し側が `modal` で渡す。
 */
export default function Panel(props: Props) {
  // 閉じる動きの間は、親が中身を空にしていても、開いていたときの最後の中身を描き続ける。
  // open の間は毎回上書きするので、focusKey の切り替えで古い中身は残らない (同じ値を書くだけなので StrictMode の二重描画でも壊れない)。
  const lastRef = useRef({ header: props.header, children: props.children });
  if (props.open) {
    lastRef.current = { header: props.header, children: props.children };
  }
  const shown = props.open ? props : lastRef.current;

  const content = (
    <>
      <header className={styles.head}>
        <div className={styles.header}>{shown.header}</div>
        <IconButton icon="x" label={t("common.close")} onClick={props.onClose} />
      </header>
      <div className={styles.body}>{shown.children}</div>
    </>
  );

  return props.modal ? <Sheet {...props}>{content}</Sheet> : <Aside {...props}>{content}</Aside>;
}

function Sheet(props: Props & { children: ReactNode }) {
  const dialog = useModalDialog({ open: props.open, onClose: props.onClose });
  return (
    <dialog
      ref={dialog.ref}
      className={styles.sheet}
      aria-label={props.label}
      // 閉じる動きの間は描画が残るので、操作を受けないようにする。
      inert={props.open ? undefined : true}
      {...dialog.handlers}
    >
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
  const skipMotionRef = useRef(props.skipMotion ?? defaultSkipMotion);
  skipMotionRef.current = props.skipMotion ?? defaultSkipMotion;

  // 閉じる動きの間 (open が false でも aside を残す間) は true。閉じ始めに立て、開き直しで下ろす。
  const [closing, setClosing] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setClosing(!open && !skipMotionRef.current());
  }

  // 閉じ始めの cleanup が、StrictMode の再実行ではなく本当の閉じ始めかを見分けるために、描画時点の open を持つ。
  const openRef = useRef(open);
  openRef.current = open;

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

  // 閉じ始め (open が false になった時点。閉じる動きの間もパネルは残る) と unmount で、
  // フォーカスが行き場を失っていれば元の要素へ戻す。フォーカスがパネルの中に残っていれば行き場なしとみなす。
  // パネルが開いたままの cleanup (StrictMode の二重実行) では何もしない。
  useEffect(() => {
    const aside = asideRef.current;
    if (!open || !aside) {
      return;
    }
    return () => {
      // StrictMode の再実行は ref を外すので、ref ではなく effect 時点の要素で判定する。
      if (openRef.current && aside.isConnected) {
        return;
      }
      const target = returnRef.current;
      returnRef.current = null;
      const active = document.activeElement;
      const lost = !active || active === document.body || aside.contains(active);
      if (target?.isConnected && target !== document.body && lost) {
        (target as HTMLElement).focus?.();
      } else if (active && aside.contains(active)) {
        // 閉じる動きの間パネルは残る (inert) ので、戻す先が無ければ、中のフォーカスはここで外す。
        (active as HTMLElement).blur?.();
      }
    };
  }, [open]);

  // 閉じる動きが終わったら外す。終わりのイベントが届かない場合に備え、長さ + 余裕のタイマーでも外す。
  useEffect(() => {
    if (!closing) {
      return;
    }
    const timer = setTimeout(() => setClosing(false), CLOSE_MS + CLOSE_MARGIN_MS);
    return () => clearTimeout(timer);
  }, [closing]);

  if (!open && !closing) {
    return null;
  }

  return (
    <aside
      ref={asideRef}
      className={styles.panel}
      aria-label={props.label}
      tabIndex={-1}
      data-panel=""
      data-closing={open ? undefined : ""}
      inert={open ? undefined : true}
      onTransitionEnd={(event) => {
        if (!open && event.target === event.currentTarget) {
          setClosing(false);
        }
      }}
    >
      <div className={styles.frame}>{props.children}</div>
    </aside>
  );
}
