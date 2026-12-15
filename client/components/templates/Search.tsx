import { type ReactNode, useMemo } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import type { components } from "../../lib/api/schema.d.ts";
import { formatMonthDayWeekday, isSameZonedDay, zonedFromEpochMs } from "../../lib/datetime.ts";
import type { DayGroup } from "../../lib/program-search.ts";
import { serviceOfProgram } from "../../lib/service.ts";
import { t } from "../../locales/i18n.ts";
import Button from "../atoms/Button.tsx";
import { buttonClassName } from "../atoms/buttonClassName.ts";
import Icon from "../atoms/Icon.tsx";
import SectionTitle from "../atoms/SectionTitle.tsx";
import Skeleton from "../atoms/Skeleton.tsx";
import List from "../molecules/List.tsx";
import ListSkeleton from "../molecules/ListSkeleton.tsx";
import State from "../molecules/State.tsx";
import SearchResultRow from "../organisms/Search/ResultRow.tsx";
import styles from "./Search.module.css";

type Program = components["schemas"]["MirakurunProgram"];
type Service = components["schemas"]["MirakurunService"];
type Schedule = components["schemas"]["WebRecordingSchedule"];

type Props = {
  /** 結果の状態。loading は件数と一覧の位置を骨組みに、error は取得失敗の表示にする。 */
  status: "loading" | "error" | "ready";

  /** error の「再試行」。 */
  onRetry: () => void;

  /** 検索語 (URL の ?q=)。空なら status に関わらず、入力を促す表示を出す。 */
  query: string;

  /** 一致した番組を日ごとにまとめたもの。ready のときに渡す。 */
  groups: DayGroup[];

  /** 局名とバッジの解決に使う局の一覧。 */
  services: Service[];

  /** 録画の予約。あれば行の末尾に状態のバッジを出す。 */
  schedules: Schedule[];

  /** 現在時刻 (epoch ms)。日の見出しの「今日」の判定に使う。データ源 (route) が注入する。 */
  currentEpochMs: number;

  /** 結果の行を選ぶ (番組詳細を開く)。 */
  onSelect: (program: Program) => void;

  /** 「キーワード録画にする」の行き先。 */
  keywordLinkProps: LinkProps;

  /** 重なり (番組詳細のパネル) 用のスロット。結果と同じ枠に入る。 */
  children?: ReactNode;
};

/**
 * 検索のページ。検索語に一致する、今後 7 日の番組を日ごとの節に分けて並べる。行を押すと番組詳細が
 * 開く (`children` に route が流し込む)。一致が無いときと一覧の末尾には、同じ検索語でキーワード録画を
 * 作るリンクを出す。
 */
export default function Search(props: Props) {
  const query = props.query.trim();
  const count = props.groups.reduce((sum, group) => sum + group.programs.length, 0);
  const scheduleByProgram = useMemo(
    () => new Map(props.schedules.map((schedule) => [schedule.program.id, schedule])),
    [props.schedules],
  );
  const now = zonedFromEpochMs(props.currentEpochMs);

  const keywordLink = (variant: "default" | "quiet") => (
    <Link
      {...props.keywordLinkProps}
      className={buttonClassName({ variant, className: styles.keywordLink })}
    >
      <Icon name="plus" size={16} />
      {t("search.addKeyword", { query })}
    </Link>
  );

  let body: ReactNode;
  if (query === "") {
    body = <State title={t("search.prompt.title")} description={t("search.prompt.description")} />;
  } else if (props.status === "loading") {
    body = (
      <>
        <Skeleton width="20rem" height="1.2rem" />
        <ListSkeleton rows={4} label={t("common.loading")} />
      </>
    );
  } else if (props.status === "error") {
    body = (
      <State
        variant="error"
        title={t("search.loadFailed")}
        description={t("recordings.loadFailedDescription")}
        action={
          <Button icon="refresh-cw" onClick={props.onRetry}>
            {t("common.retry")}
          </Button>
        }
      />
    );
  } else if (count === 0) {
    body = (
      <State
        title={t("search.noResults.title", { query })}
        description={t("search.noResults.description")}
        action={keywordLink("default")}
      />
    );
  } else {
    body = (
      <>
        <p role="status" className={styles.summary}>
          {t("search.summary", { query, num: count })}
        </p>
        {props.groups.map((group) => (
          <section key={group.dayEpochMs} className={styles.section}>
            <SectionTitle as="h3">
              {isSameZonedDay(zonedFromEpochMs(group.dayEpochMs), now)
                ? t("search.today")
                : formatMonthDayWeekday(group.dayEpochMs)}
            </SectionTitle>
            <List>
              {group.programs.map((program) => (
                <SearchResultRow
                  key={program.id}
                  program={program}
                  service={serviceOfProgram(props.services, program)}
                  schedule={scheduleByProgram.get(program.id)}
                  onSelect={() => props.onSelect(program)}
                />
              ))}
            </List>
          </section>
        ))}
        <div className={styles.keyword}>{keywordLink("quiet")}</div>
      </>
    );
  }

  return (
    <div className={styles.frame}>
      <main className={styles.page}>
        <div className={styles.pageInner}>{body}</div>
      </main>
      {props.children}
    </div>
  );
}
