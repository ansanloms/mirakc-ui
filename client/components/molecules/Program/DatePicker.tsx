import { useRef, useState } from "react";

import Button from "../../atoms/Button.tsx";
import IconButton from "../../atoms/IconButton.tsx";
import Icon from "../../atoms/Icon.tsx";
import Menu from "../Menu.tsx";
import {
  formatMdZoned,
  formatWeekdayZoned,
  isSameZonedDay,
  zonedFromEpochMs,
} from "../../../lib/datetime.ts";
import { t } from "../../../locales/i18n.ts";
import styles from "./DatePicker.module.css";

type Props = {
  /** 表示対象日（タイムゾーン付き。日単位で扱う）。 */
  targetDate: Temporal.ZonedDateTime;

  /** 日付を切り替える。 */
  onChangeDate: (date: Temporal.ZonedDateTime) => void;

  /**
   * 現在時刻 (epoch ms)。データ源 (route) が注入する。「今日」の判定に使う。
   * 選べる日の起点と、前日へ戻るボタンの無効化がこれに従う。
   */
  currentEpochMs: number;

  /** メニューに並べる日数（今日からの日数）。 */
  dayCount?: number;
};

/** today（その日の 0:00）起点で count 日分の ZonedDateTime を生成する。 */
function buildDays(count: number, today: Temporal.ZonedDateTime): Temporal.ZonedDateTime[] {
  const out: Temporal.ZonedDateTime[] = [];
  for (let i = 0; i < count; i++) {
    out.push(today.add({ days: i }));
  }
  return out;
}

/** 「12/14(月)」の形。 */
function formatDay(date: Temporal.ZonedDateTime): string {
  return `${formatMdZoned(date)}(${formatWeekdayZoned(date)})`;
}

/**
 * 番組表ツールバーの日付ナビゲーション。前日/翌日ボタンと、今日起点の
 * メニューで表示対象日を切り替える。開閉状態は自身で持つ。
 */
export default function ProgramDatePicker(props: Props) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const today = zonedFromEpochMs(props.currentEpochMs).startOfDay();
  const days = buildDays(props.dayCount ?? 8, today);
  const last = days[days.length - 1];
  const targetDate = props.targetDate;

  const isToday = isSameZonedDay(targetDate, today);
  const isLast = isSameZonedDay(targetDate, last);

  const shiftDay = (offset: number) => {
    props.onChangeDate(targetDate.startOfDay().add({ days: offset }));
  };

  const pick = (key: string) => {
    const date = days.find((d) => d.toString() === key);
    if (date) {
      props.onChangeDate(date);
    }
    setOpen(false);
  };

  return (
    <div className={styles.dateSwitch}>
      <IconButton
        icon="chevron-left"
        variant="line"
        label={t("program.toolbar.prevDay")}
        disabled={isToday}
        onClick={() => shiftDay(-1)}
      />
      <div className={styles.datePick}>
        <Button
          ref={anchorRef}
          className={styles.dateCur}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {formatDay(targetDate)}
          <Icon name="chevron-down" size={16} />
        </Button>
        <Menu
          open={open}
          onClose={() => setOpen(false)}
          label={t("program.toolbar.pickDate")}
          options={days.map((date) => ({
            value: date.toString(),
            label: formatDay(date),
            caption: isSameZonedDay(date, today) ? t("program.toolbar.today") : undefined,
          }))}
          value={days.find((d) => isSameZonedDay(d, targetDate))?.toString() ?? ""}
          onSelect={pick}
          anchorRef={anchorRef}
        />
      </div>
      <IconButton
        icon="chevron-right"
        variant="line"
        label={t("program.toolbar.nextDay")}
        disabled={isLast}
        onClick={() => shiftDay(1)}
      />
    </div>
  );
}
