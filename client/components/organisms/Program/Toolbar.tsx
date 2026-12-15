import ProgramDatePicker from "../../molecules/Program/DatePicker.tsx";
import Button from "../../atoms/Button.tsx";
import ChannelTypeTabList from "../../molecules/Program/ChannelTypeTabList.tsx";
import type { ChannelType } from "../../../lib/service.ts";
import { t } from "../../../locales/i18n.ts";
import styles from "./Toolbar.module.css";

type Props = {
  /** 表示対象日（タイムゾーン付き。日単位で扱う）。 */
  targetDate: Temporal.ZonedDateTime;

  /** 日付を切り替える。 */
  onChangeDate: (date: Temporal.ZonedDateTime) => void;

  /** 選択中の channel type。 */
  channelType: ChannelType;

  /** channel type を切り替える。 */
  onChangeChannelType: (channelType: ChannelType) => void;

  /** 「現在」を押したとき。表示を今の時刻へ戻す。 */
  onNow: () => void;

  /** 「今日」の基準時刻。日付ナビゲーションの起点に使う。テスト時に固定できるよう注入可能。 */
  now?: Temporal.ZonedDateTime;
};

/** 番組表ページ上部のツールバー。日付ナビ・「現在」・channel type タブを束ねる。 */
export default function ProgramToolbar(props: Props) {
  return (
    <div className={styles.toolbar}>
      <ProgramDatePicker
        targetDate={props.targetDate}
        onChangeDate={props.onChangeDate}
        now={props.now}
      />
      <Button className={styles.now} onClick={props.onNow}>
        {t("program.now")}
      </Button>
      <div className={styles.spacer} />
      <ChannelTypeTabList
        channelType={props.channelType}
        onChangeChannelType={props.onChangeChannelType}
      />
    </div>
  );
}
