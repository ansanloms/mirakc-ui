import { type ReactNode, useLayoutEffect, useRef } from "react";
import type { components } from "../../lib/api/schema.d.ts";
import { type ChannelType, channelTypeLabel, sortServices } from "../../lib/service.ts";
import { startOfHourEpochMs } from "../../lib/datetime.ts";
import { t } from "../../locales/i18n.ts";
import ProgramToolbar from "../organisms/Program/Toolbar.tsx";
import ProgramTable from "../organisms/Program/Table.tsx";
import Button from "../atoms/Button.tsx";
import Skeleton from "../atoms/Skeleton.tsx";
import State from "../molecules/State.tsx";
import styles from "./Program.module.css";

type Program = components["schemas"]["MirakurunProgram"];
type Service = components["schemas"]["MirakurunService"];
type Schedule = components["schemas"]["WebRecordingSchedule"];

/** 読み込み中の骨組み。局の数が分からないので 6 列に固定し、列ごとに高さを変える。 */
const SKELETON_COLUMNS = [
  ["5.6rem", "15.2rem", "9.6rem", "20rem", "12rem"],
  ["12rem", "8rem", "22rem", "9.6rem", "14rem"],
  ["20rem", "9.6rem", "9.6rem", "15.2rem", "8rem"],
  ["8rem", "22rem", "12rem", "9.6rem", "15.2rem"],
  ["15.2rem", "9.6rem", "15.2rem", "12rem", "9.6rem"],
  ["9.6rem", "12rem", "20rem", "8rem", "15.2rem"],
];

type Props = {
  /** 取得の状態。どの状態でもツールバーは出す。 */
  status: "loading" | "error" | "ready";

  /** 取得の失敗から再試行する (error で出す「再試行」)。 */
  onRetry: () => void;

  /** 「現在」を押したとき。表示を今の時刻へ戻す。 */
  onNow: () => void;

  /** 配局一覧。 */
  services: Service[];

  /** 番組一覧。 */
  programs: Program[];

  /** 録画予約一覧。 */
  recordingSchedules: Schedule[];

  /** 表示日時（タイムゾーン付き）。 */
  targetDate: Temporal.ZonedDateTime;

  /** 表示日時を設定する。 */
  setTargetDate: (targetDate: Temporal.ZonedDateTime) => void;

  /** 現在時刻。番組表の現在時刻ラインに使う。データ源 (route) が注入する。 */
  currentDate: Temporal.ZonedDateTime;

  /** 表示中の channel type (URL のパスに連動)。 */
  channelType: ChannelType;

  /** channel type を切り替える。 */
  onChangeChannelType: (channelType: ChannelType) => void;

  /** 番組を選択する (詳細へ遷移する)。 */
  onSelectProgram: (program: Program) => void;

  /** 開いている番組の id (URL の ?program=)。そのセルが見える位置へ、番組ごとに 1 回だけ寄せる。 */
  selectedProgramId?: number;

  /** 詳細のパネル用のスロット。表と同じ枠に入り、右端に重なる。 */
  children?: ReactNode;
};

/**
 * 番組表ページ。ツールバー・凡例・グリッドを束ねる。詳細のパネルは
 * route が描画し、`children` として表の右端に重なる。
 */
export default function Program(props: Props) {
  const channelType = props.channelType;
  const scrollRef = useRef<HTMLDivElement>(null);

  // 選んだ番組のセルを、見える位置へ寄せる。寄せた id を覚え、番組の再取得では寄せ直さない。
  // 直リンクでは番組の到着の後にセルが現れるので、番組の一覧を依存に入れる。
  const scrolledIdRef = useRef<number | undefined>(undefined);
  const { selectedProgramId, programs } = props;
  useLayoutEffect(() => {
    if (selectedProgramId === undefined) {
      scrolledIdRef.current = undefined;
      return;
    }
    if (scrolledIdRef.current === selectedProgramId) {
      return;
    }
    const cell = scrollRef.current?.querySelector(`[data-program-id="${selectedProgramId}"]`);
    if (cell && typeof cell.scrollIntoView === "function") {
      cell.scrollIntoView({ block: "nearest", inline: "nearest" });
      scrolledIdRef.current = selectedProgramId;
    }
  }, [selectedProgramId, programs, props.status]);

  // 「現在」= 表の縦のスクロールを先頭 (今の時の頭) へ戻す。横は動かさない。
  const handleNow = () => {
    props.onNow();
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  // targetDate の「時」の先頭を起点に 24 時間分。
  const displayFromMs = startOfHourEpochMs(props.targetDate.epochMilliseconds);
  const displayToMs = displayFromMs + 24 * 60 * 60 * 1000;

  const filteredServices = sortServices(
    props.services.filter((service) => service.channel.type === channelType),
  );

  return (
    <>
      <ProgramToolbar
        targetDate={props.targetDate}
        onChangeDate={props.setTargetDate}
        channelType={channelType}
        onChangeChannelType={props.onChangeChannelType}
        onNow={handleNow}
      />
      <div className={styles.stage}>
        {props.status === "loading" ? (
          <div className={styles.skeleton} role="status" aria-label={t("program.loading")}>
            <div className={styles.skeletonTime} />
            {SKELETON_COLUMNS.map((heights, i) => (
              <div key={i} className={styles.skeletonColumn}>
                <Skeleton height="2.4rem" className={styles.skeletonHead} />
                {heights.map((height, j) => (
                  <Skeleton key={j} height={height} />
                ))}
              </div>
            ))}
          </div>
        ) : props.status === "error" ? (
          <State
            variant="error"
            card={false}
            title={t("program.error.title")}
            description={t("program.error.description")}
            action={
              <Button icon="refresh-cw" onClick={props.onRetry}>
                {t("common.retry")}
              </Button>
            }
          />
        ) : filteredServices.length === 0 ? (
          <State
            card={false}
            title={t("program.empty.title", {
              channelType: channelTypeLabel(channelType),
            })}
            description={t("program.empty.description", {
              channelType: channelTypeLabel(channelType),
            })}
          />
        ) : (
          <ProgramTable
            services={filteredServices}
            programs={props.programs}
            recordingSchedules={props.recordingSchedules}
            displayFromMs={displayFromMs}
            displayToMs={displayToMs}
            setProgram={props.onSelectProgram}
            currentDate={props.currentDate}
            scrollRef={scrollRef}
          />
        )}
        {props.children}
      </div>
    </>
  );
}
