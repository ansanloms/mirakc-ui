import { useEffect, useRef } from "react";
import type { FocusEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from "react";
import Icon from "../atoms/Icon.tsx";
import styles from "./Menu.module.css";

export type MenuOption = {
  value: string;
  label: ReactNode;
  /** 行の右に出す補足の文字。 */
  caption?: ReactNode;
};

type Props = {
  /** 開いているか。false のときは何も描かず、監視も付けない。 */
  open: boolean;
  /** Esc・外側の押下・フォーカスが外へ出たときに呼ぶ。閉じるのは呼び出し側。 */
  onClose: () => void;
  /** メニューの `aria-label`。 */
  label: string;
  options: MenuOption[];
  /** 選択中の値。 */
  value: string;
  onSelect: (value: string) => void;
  /** 押した部品。外側の判定から除き、Esc と選択のあとにフォーカスを戻す。 */
  anchorRef: RefObject<HTMLElement | null>;
};

/**
 * 1 つを選ぶメニュー。位置は親 (position: relative) の下で、モバイルでは画面の下のシート。
 * 開閉の state は持たない。
 */
export default function Menu({ open, onClose, label, options, value, onSelect, anchorRef }: Props) {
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
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) {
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
      const active = document.activeElement;
      if (
        active !== null &&
        active !== document.body &&
        !groupRef.current?.contains(active) &&
        !anchorRef.current?.contains(active)
      ) {
        return;
      }
      e.preventDefault();
      requestCloseRef.current();
      anchorRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, anchorRef]);

  // 開いたら選択中の項目 (無ければ先頭) にフォーカスを移す。
  useEffect(() => {
    if (!open) {
      return;
    }
    const items = groupRef.current?.querySelectorAll<HTMLButtonElement>("button");
    const checked = groupRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]');
    (checked ?? items?.[0])?.focus();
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
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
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
    if (!(next instanceof Node)) {
      return;
    }
    if (groupRef.current?.contains(next) || anchorRef.current?.contains(next)) {
      return;
    }
    requestClose();
  };

  const hasChecked = options.some((option) => option.value === value);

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
        className={styles.menu}
        onKeyDown={onGroupKeyDown}
        onBlur={onGroupFocusOut}
      >
        {options.map((option, index) => {
          const checked = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={checked}
              tabIndex={checked || (!hasChecked && index === 0) ? 0 : -1}
              className={styles.option}
              onClick={() => {
                onSelect(option.value);
                anchorRef.current?.focus();
              }}
            >
              <span className={styles.label}>{option.label}</span>
              {option.caption !== undefined && (
                <span className={styles.caption}>{option.caption}</span>
              )}
              {checked && <Icon name="check" size={16} />}
            </button>
          );
        })}
      </div>
    </>
  );
}
