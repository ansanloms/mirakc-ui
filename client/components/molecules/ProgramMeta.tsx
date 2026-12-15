import type { ReactNode } from "react";
import type { components } from "../../lib/api/schema.d.ts";
import ChannelBadge from "../atoms/ChannelBadge.tsx";
import styles from "./ProgramMeta.module.css";

type Service = components["schemas"]["MirakurunService"];

type Props = {
  /** 番組の局。無ければバッジと局名を出さない。 */
  service?: Service;

  /** 放送時刻の表記 (等幅で出す)。 */
  children: ReactNode;
};

/** 番組の補足。局のバッジと局名、放送時刻を 1 行 (幅が足りなければ折り返し) に並べる。 */
export default function ProgramMeta(props: Props) {
  return (
    <span className={styles.meta}>
      {props.service && (
        <span className={styles.service}>
          <ChannelBadge service={props.service} size="xs" />
          {props.service.name}
        </span>
      )}
      <span className={styles.time}>{props.children}</span>
    </span>
  );
}
