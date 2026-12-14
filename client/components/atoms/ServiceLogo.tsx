import { useState } from "react";
import type { components } from "../../lib/api/schema.d.ts";
import { serviceLogoUrl } from "../../lib/service.ts";
import styles from "./ServiceLogo.module.css";

type Service = components["schemas"]["MirakurunService"];

type Props = {
  /** サービス (チャンネル)。ロゴ URL を導出する。 */
  service: Service;
};

/**
 * 局ロゴ。ロゴが無い、または読み込みに失敗したときは何も描画しない。
 * 局名は隣接するテキストが担うので、alt は空にして読み上げの重複を避ける。
 */
export default function ServiceLogo({ service }: Props) {
  // 失敗は URL に結び付けて覚える。別サービスが渡れば src が変わり、失敗は持ち越されない。
  const [failedSrc, setFailedSrc] = useState<string>();
  const src = serviceLogoUrl(service);

  if (src === undefined || src === failedSrc) {
    return null;
  }

  return (
    <img
      className={styles.logo}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
