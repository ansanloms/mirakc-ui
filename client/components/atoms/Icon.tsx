import { type IconName, icons } from "../../assets/images/icons/index.ts";

type Props = {
  /** Lucide のアイコン名 (kebab-case)。 */
  name: IconName;
  /** サイズ (px)。 */
  size?: number;
  spin?: boolean;
};

export default function Icon({ name, size = 20, spin }: Props) {
  const Svg = icons[name];
  return (
    <Svg
      width={size}
      height={size}
      aria-hidden="true"
      data-icon={name}
      className={spin ? "animate-spin" : undefined}
    />
  );
}
