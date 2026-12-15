import { useState } from "react";
import Button from "../../atoms/Button.tsx";
import Select from "../../atoms/Select.tsx";
import { t } from "../../../locales/i18n.ts";
import styles from "./DefaultsButton.module.css";

/** select に出す地域の選択肢。 */
export type DefaultRegionOption = { id: string; label: string };

type Props = {
  /** 地域の選択肢 (デフォルトデータの地域一覧)。空なら何も描画しない。 */
  regions: DefaultRegionOption[];

  /** 登録処理中。操作を無効にする。 */
  busy?: boolean;

  /** 枠を開く前に呼ぶ。false を返すと開かない (理由の通知は呼び出し側が出す)。 */
  onBeforeOpen?: () => boolean;

  /** 選択中の地域でデフォルトを一括登録する。 */
  onApply: (regionId: string) => void;
};

/**
 * 地域の既定値の一括追加。開くボタンを押すと、地域の選択と「追加」「キャンセル」が出る。
 * 既存の設定は残し、既定値は追加で登録する。mirakc に無い channel は無視する
 * (振り分けは呼び出し側 = route の planDefaultApply が行う)。結果の通知は呼び出し側が出す。
 */
export default function DefaultsButton(props: Props) {
  const [regionId, setRegionId] = useState(props.regions[0]?.id ?? "");
  const [open, setOpen] = useState(false);

  if (props.regions.length === 0) {
    return null;
  }

  if (!open) {
    return (
      <Button
        variant="quiet"
        disabled={props.busy}
        onClick={() => {
          if (props.onBeforeOpen?.() === false) {
            return;
          }
          setOpen(true);
        }}
      >
        {t("liveComment.defaults.button")}
      </Button>
    );
  }

  return (
    <div className={styles.panel}>
      <p className={styles.note}>{t("liveComment.defaults.confirm")}</p>
      <div className={styles.bar}>
        <Select
          className={styles.select}
          value={regionId}
          disabled={props.busy}
          aria-label={t("liveComment.defaults.regionLabel")}
          onChange={(e) => setRegionId(e.target.value)}
        >
          {props.regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.label}
            </option>
          ))}
        </Select>
        <Button
          variant="primary"
          disabled={props.busy}
          onClick={() => {
            props.onApply(regionId);
            setOpen(false);
          }}
        >
          {t("liveComment.defaults.apply")}
        </Button>
        <Button onClick={() => setOpen(false)}>{t("liveComment.defaults.cancel")}</Button>
      </div>
    </div>
  );
}
