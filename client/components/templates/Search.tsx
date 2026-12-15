import { type ReactNode, useMemo } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import type { components } from "../../lib/api/schema.d.ts";
import { formatMonthDayWeekday, isSameZonedDay, zonedFromEpochMs } from "../../lib/datetime.ts";
import type { DayGroup, ScheduleDayGroup, SearchFilter } from "../../lib/program-search.ts";
import { serviceOfProgram } from "../../lib/service.ts";
import { t } from "../../locales/i18n.ts";
import Button from "../atoms/Button.tsx";
import { buttonClassName } from "../atoms/buttonClassName.ts";
import Icon from "../atoms/Icon.tsx";
import SectionTitle from "../atoms/SectionTitle.tsx";
import Segmented from "../atoms/Segmented.tsx";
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

  /** 切り替えの選択 (URL の ?filter=)。 */
  filter: SearchFilter;

  /** 切り替えを選び直す。 */
  onFilterChange: (filter: SearchFilter) => void;

  /** 「すべて」の件数。出さないとき (検索語が空・取得前) は渡さない。 */
  allCount?: number;

  /** 「録画予約」の件数 (検索語で絞った後)。取得前は渡さない。 */
  reservedCount?: number;

  /** 「すべて」で一致した番組を日ごとにまとめたもの。ready のときに渡す。 */
  groups: DayGroup[];

  /** 「録画予約」の予約を、番組の開始の日ごと (新しい順) にまとめたもの。ready のときに渡す。 */
  reservedGroups: ScheduleDayGroup[];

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

  /** 番組詳細のパネル用のスロット。結果と同じ枠に入り、右端に重なる。 */
  children?: ReactNode;
};

/** 切り替えの項目名に件数を添える。件数が無ければ項目名だけ。 */
function withCount(label: string, count: number | undefined): string {
  return count === undefined ? label : `${label} ${count}`;
}

/**
 * 検索のページ。「すべて」は検索語に一致する、今後 7 日の番組を日ごとの節に分けて並べる。一致が無い
 * ときと一覧の末尾には、同じ検索語でキーワード録画を作るリンクを出す。「録画予約」は予約を開始の
 * 新しい順に、同じ日ごとの節で並べる。行を押すと番組詳細が開く (`children` に route が流し込む)。
 */
export default function Search(props: Props) {
  const query = props.query.trim();
  const reserved = props.filter === "reserved";
  const count = props.groups.reduce((sum, group) => sum + group.programs.length, 0);
  const reservedTotal = props.reservedGroups.reduce(
    (sum, group) => sum + group.schedules.length,
    0,
  );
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

  const dayHeading = (dayEpochMs: number) =>
    isSameZonedDay(zonedFromEpochMs(dayEpochMs), now)
      ? t("search.today")
      : formatMonthDayWeekday(dayEpochMs);

  let body: ReactNode;
  if (!reserved && query === "") {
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
  } else if (reserved && reservedTotal === 0) {
    body =
      query === "" ? (
        <State
          title={t("search.reserved.empty.title")}
          description={t("search.reserved.empty.description")}
        />
      ) : (
        <State
          title={t("search.reserved.noResults.title", { query })}
          description={t("search.reserved.noResults.description")}
        />
      );
  } else if (reserved) {
    body = props.reservedGroups.map((group) => (
      <section key={group.dayEpochMs} className={styles.section}>
        <SectionTitle as="h3">{dayHeading(group.dayEpochMs)}</SectionTitle>
        <List>
          {group.schedules.map((schedule) => (
            <SearchResultRow
              key={schedule.program.id}
              program={schedule.program}
              service={serviceOfProgram(props.services, schedule.program)}
              schedule={schedule}
              onSelect={() => props.onSelect(schedule.program)}
            />
          ))}
        </List>
      </section>
    ));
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
            <SectionTitle as="h3">{dayHeading(group.dayEpochMs)}</SectionTitle>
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
        <div className={styles.pageInner}>
          <Segmented
            label={t("search.filter.label")}
            className={styles.filter}
            options={[
              { value: "all", label: withCount(t("search.filter.all"), props.allCount) },
              {
                value: "reserved",
                label: withCount(t("search.filter.reserved"), props.reservedCount),
              },
            ]}
            value={props.filter}
            onChange={props.onFilterChange}
          />
          {body}
        </div>
      </main>
      {props.children}
    </div>
  );
}
