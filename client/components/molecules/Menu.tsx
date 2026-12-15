import { useEffect, useRef } from "react";
import type { FocusEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from "react";
import Icon from "../atoms/Icon.tsx";
import styles from "./Menu.module.css";

type MenuOption = {
  value: string;
  label: ReactNode;
  /** 行の右に出す補足の文字。 */
  caption?: ReactNode;
};

type MenuGroup = {
  /** 節の見出しと `aria-label`。 */
  label: string;
  options: MenuOption[];
  /** 選択中の値。 */
  value: string;
  onSelect: (value: string) => void;
};

export type MenuCommonProps = {
  /** 開いているか。false のときは何も描かず、監視も付けない。 */
  open: boolean;
  /** Esc・外側の押下・フォーカスが外へ出たときに呼ぶ。閉じるのは呼び出し側。 */
  onClose: () => void;
  /** メニューの `aria-label`。 */
  label: string;
  /** 押した部品。外側の判定から除き、Esc と選択のあとにフォーカスを戻す。 */
  anchorRef: RefObject<HTMLElement | null>;
  /** 親の下 (`bottom`) か上 (`top`) か。モバイルのシートでは効かない。 */
  placement?: "bottom" | "top";
  /** 親の左端 (`start`) か右端 (`end`) に揃えるか。モバイルのシートでは効かない。 */
  align?: "start" | "end";
  /** `video` は映像の上に浮かべるときの、配色に依らない暗いすりガラス。モバイルのシートは変わらない。 */
  tone?: "default" | "video";
};

export type MenuSingleProps = {
  options: MenuOption[];
  /** 選択中の値。 */
  value: string;
  onSelect: (value: string) => void;
  groups?: never;
};

type MenuGroupedProps = {
  /** 節に分けて並べる。選んだらその節の `onSelect` を呼んで閉じる。 */
  groups: MenuGroup[];
  options?: never;
  value?: never;
  onSelect?: never;
};

type Props = MenuCommonProps & (MenuSingleProps | MenuGroupedProps);

// 小窓 (別の window) で生まれたノードは、メインの `Node` の instanceof が偽になる。
function isNode(target: EventTarget | null): target is Node {
  return target !== null && typeof (target as Node).nodeType === "number";
}

/**
 * 1 つを選ぶメニュー。位置は親 (position: relative) の下で、モバイルでは画面の下のシート。
 * `groups` を渡すと節に分けて並べ、選ぶと閉じる。開閉の state は持たない。
 */
export default function Menu(props: Props) {
  const {
    open,
    onClose,
    label,
    anchorRef,
    placement = "bottom",
    align = "start",
    tone = "default",
  } = props;
  const groupRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // 開いている 1 回の間に onClose を呼ぶのは 1 回だけにする。
  const closedRef = useRef(false);
  const requestClose = () => {
    if (closedRef.current) {
      return;
    }
    closedRef.current = true;
    onCloseRef.current();
  };
  const requestCloseRef = useRef(requestClose);
  requestCloseRef.current = requestClose;

  useEffect(() => {
    if (!open) {
      return;
    }
    closedRef.current = false;
    // Document Picture-in-Picture の小窓では、グローバルの document に付けたリスナへ操作が届かない。
    const doc = groupRef.current?.ownerDocument ?? document;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!isNode(target)) {
        return;
      }
      // 幕は click で閉じる。押した瞬間に閉じると、指を離したときの click が下の要素へ抜ける。
      if (
        groupRef.current?.contains(target) ||
        anchorRef.current?.contains(target) ||
        scrimRef.current?.contains(target)
      ) {
        return;
      }
      requestCloseRef.current();
    };
    // Esc。フォーカスがメニュー・anchor・body のどれかにあるときだけ扱い、他の重なりの Esc は奪わない。
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) {
        return;
      }
      const active = doc.activeElement;
      if (
        active !== null &&
        active !== doc.body &&
        !groupRef.current?.contains(active) &&
        !anchorRef.current?.contains(active)
      ) {
        return;
      }
      e.preventDefault();
      requestCloseRef.current();
      anchorRef.current?.focus();
    };
    doc.addEventListener("pointerdown", onPointerDown);
    doc.addEventListener("keydown", onKeyDown);
    return () => {
      doc.removeEventListener("pointerdown", onPointerDown);
      doc.removeEventListener("keydown", onKeyDown);
    };
  }, [open, anchorRef]);

  // 開いたら Tab の止まる項目にフォーカスを移す。
  // 単一では選択中の項目 (無ければ先頭)、節つきでは最初の節の選択中の項目 (無ければ先頭)。
  useEffect(() => {
    if (!open) {
      return;
    }
    groupRef.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
  }, [open]);

  if (!open) {
    return null;
  }

  const onGroupKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      return;
    }
    e.preventDefault();
    const items = Array.from(groupRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const current = items.indexOf(
      (groupRef.current?.ownerDocument ?? document).activeElement as HTMLButtonElement,
    );
    let next: number;
    if (e.key === "Home") {
      next = 0;
    } else if (e.key === "End") {
      next = items.length - 1;
    } else {
      next = e.key === "ArrowDown" ? current + 1 : current - 1;
    }
    items[Math.min(Math.max(next, 0), items.length - 1)]?.focus();
  };

  // Tab でメニューの外へ出たら閉じる。relatedTarget が null のときは外側の pointerdown が扱う。
  const onGroupFocusOut = (e: FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget;
    if (!isNode(next)) {
      return;
    }
    if (groupRef.current?.contains(next) || anchorRef.current?.contains(next)) {
      return;
    }
    requestClose();
  };

  const renderOptions = (
    options: MenuOption[],
    value: string,
    onSelect: (value: string) => void,
    closeOnSelect: boolean,
    tabStop: boolean,
  ) => {
    const hasChecked = options.some((option) => option.value === value);
    return options.map((option, index) => {
      const checked = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          role="menuitemradio"
          aria-checked={checked}
          tabIndex={tabStop && (checked || (!hasChecked && index === 0)) ? 0 : -1}
          className={styles.option}
          onClick={() => {
            onSelect(option.value);
            if (closeOnSelect) {
              requestClose();
            }
            anchorRef.current?.focus();
          }}
        >
          <span className={styles.label}>{option.label}</span>
          {option.caption !== undefined && <span className={styles.caption}>{option.caption}</span>}
          {checked && <Icon name="check" size={16} />}
        </button>
      );
    });
  };

  const menuClass = [
    styles.menu,
    placement === "top" ? styles.top : "",
    align === "end" ? styles.end : "",
    tone === "video" ? styles.video : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div
        ref={scrimRef}
        className={styles.scrim}
        aria-hidden="true"
        onClick={() => {
          requestClose();
          anchorRef.current?.focus();
        }}
      />
      <div
        ref={groupRef}
        role="menu"
        aria-label={label}
        className={menuClass}
        onKeyDown={onGroupKeyDown}
        onBlur={onGroupFocusOut}
      >
        {props.groups
          ? props.groups.map((group, groupIndex) => (
              <div key={groupIndex} role="group" aria-label={group.label} className={styles.group}>
                <h3 className={styles.heading}>{group.label}</h3>
                {renderOptions(group.options, group.value, group.onSelect, true, groupIndex === 0)}
              </div>
            ))
          : renderOptions(props.options, props.value, props.onSelect, false, true)}
      </div>
    </>
  );
}
