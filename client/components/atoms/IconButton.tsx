import type { ComponentProps } from "react";
import Icon from "./Icon.tsx";
import type { IconName } from "./icons.ts";
import styles from "./IconButton.module.css";

type Props = Omit<ComponentProps<"button">, "children"> & {
  /** Lucide のアイコン名。 */
  icon: IconName;
  /** アクセシブルなラベル (aria-label)。 */
  label: string;
  /** 見た目の種類。plain は枠なし、line は枠つき。 */
  variant?: "plain" | "line";
  /** 削除などの破壊的な操作。hover で赤くする。 */
  danger?: boolean;
};

/** 正方形のアイコンボタン。アイコンは 20px 固定。 */
export default function IconButton({
  icon,
  label,
  variant = "plain",
  danger = false,
  className,
  ...rest
}: Props) {
  return (
    <button
      type="button"
      className={[styles.button, styles[variant], danger ? styles.danger : "", className]
        .filter(Boolean)
        .join(" ")}
      data-variant={variant}
      aria-label={label}
      {...rest}
    >
      <Icon name={icon} size={20} />
    </button>
  );
}
