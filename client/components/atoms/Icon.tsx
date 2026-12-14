import { type IconName, icons } from "./icons.ts";

type Props = {
  /** Lucide のアイコン名 (kebab-case)。 */
  name: IconName;
  /** サイズ (px)。線幅も大きさに比例する。 */
  size?: number;
  spin?: boolean;
};

export default function Icon({ name, size = 20, spin }: Props) {
  const LucideIcon = icons[name];
  return <LucideIcon size={size} data-icon={name} className={spin ? "animate-spin" : undefined} />;
}
