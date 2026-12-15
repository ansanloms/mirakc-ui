import type { ComponentProps } from "react";
import Icon from "./Icon.tsx";
import type { IconName } from "./icons.ts";
import { buttonClassName, type ButtonOptions } from "./buttonClassName.ts";

type Props = ComponentProps<"button"> & {
  /** 見た目の種類。 */
  variant?: ButtonOptions["variant"];
  /** 大きさ。 */
  size?: ButtonOptions["size"];
  /** 文字の前に出す Lucide のアイコン名 (16px)。 */
  icon?: IconName;
};

export default function Button({
  variant = "default",
  size = "md",
  icon,
  type = "button",
  className,
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, className })}
      data-variant={variant}
      data-size={size}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}
