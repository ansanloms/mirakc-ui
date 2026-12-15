import IconButton from "../atoms/IconButton.tsx";

type Props = {
  /** 編集ボタンのラベル (aria-label)。 */
  editLabel: string;

  /** 削除ボタンのラベル (aria-label)。 */
  removeLabel: string;

  /** 編集する。 */
  onEdit: () => void;

  /** 削除する。 */
  onRemove: () => void;

  /** 2 つとも押せなくする。 */
  disabled?: boolean;
};

/** 一覧の行の末尾に置く操作の組。編集 (鉛筆) と削除 (ゴミ箱。hover で赤くなる)。 */
export default function RowActions(props: Props) {
  return (
    <>
      <IconButton
        icon="pencil"
        label={props.editLabel}
        disabled={props.disabled}
        onClick={props.onEdit}
      />
      <IconButton
        icon="trash-2"
        label={props.removeLabel}
        danger
        disabled={props.disabled}
        onClick={props.onRemove}
      />
    </>
  );
}
