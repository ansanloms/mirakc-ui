import type { ComponentProps } from "react";
import styles from "./Card.module.css";

/** 枠と地を持つ面。中身の並びは使う側が決める。 */
export default function Card({ className, ...rest }: ComponentProps<"div">) {
  return <div {...rest} className={`${styles.card} ${className ?? ""}`} />;
}
