import { CHANNEL_TYPES, type ChannelType, channelTypeLabel } from "../../../lib/service.ts";
import { t } from "../../../locales/i18n.ts";
import Segmented from "../../atoms/Segmented.tsx";
import styles from "./ChannelTypeTabList.module.css";

type Props = {
  /** 選択中の channel type。 */
  channelType: ChannelType;

  /** channel type を切り替える。 */
  onChangeChannelType: (channelType: ChannelType) => void;

  /** 親の幅いっぱいに広げ、選択肢を等分する。 */
  block?: boolean;
};

/** 地上波 / BS / CS の channel type 切替。 */
export default function ChannelTypeTabList(props: Props) {
  const options = CHANNEL_TYPES.map((id) => ({ value: id, label: channelTypeLabel(id) }));
  return (
    <Segmented
      label={t("program.channelTypeGroup")}
      options={options}
      value={props.channelType}
      onChange={props.onChangeChannelType}
      block={props.block}
      className={styles.channelTypeTabs}
    />
  );
}
