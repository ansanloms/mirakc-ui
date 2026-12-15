import { useState } from "react";
import type { components } from "../../lib/api/schema.d.ts";
import { serviceColor, serviceLogoUrl, serviceNumber } from "../../lib/service.ts";
import styles from "./ChannelBadge.module.css";

type Service = components["schemas"]["MirakurunService"];

type Props = {
  /** サービス (チャンネル)。ロゴ・番号・色を導出する。 */
  service: Service;
  /** サイズ。 */
  size?: "sm" | "md" | "lg";
};

/**
 * 局の印。ロゴがあり読み込めていればロゴ、ロゴが無い・読み込みに失敗したときは局番号を出す。
 * どちらも同じ size で同じ幅と高さ (2:1) の枠になる。
 * ロゴの alt は空にし、読み上げ用に局番号の文字を目に見えない形で枠の中に置く。
 */
export default function ChannelBadge({ service, size = "md" }: Props) {
  // 失敗は URL に結び付けて覚える。別サービスが渡れば src が変わり、失敗は持ち越されない。
  const [failedSrc, setFailedSrc] = useState<string>();
  const src = serviceLogoUrl(service);

  if (src !== undefined && src !== failedSrc) {
    return (
      <span className={`${styles.mark} ${styles[size]}`}>
        <img
          className={styles.logo}
          src={src}
          alt=""
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
        <span className={styles.number}>{serviceNumber(service)}</span>
      </span>
    );
  }

  return (
    <span
      className={`${styles.mark} ${styles.badge} ${styles[size]}`}
      style={{ background: serviceColor(service) }}
    >
      {serviceNumber(service)}
    </span>
  );
}
