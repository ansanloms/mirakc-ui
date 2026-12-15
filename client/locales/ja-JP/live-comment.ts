export default {
  title: "実況コメント",
  add: "追加",

  // デフォルト設定の一括登録
  defaults: {
    button: "地域の既定値を追加",
    regionLabel: "地域",
    apply: "既定値を追加",
    confirm: "既存の設定はそのまま、既定値を追加します",
    cancel: "キャンセル",
    toast: {
      added: "{{count}} 件を追加しました",
      none: "追加できる既定値はありません",
      failed: "既定値を追加できませんでした",
      partial: "{{count}} 件を追加した後、失敗しました",
      unavailable: "チャンネルを取得できないため、既定値を追加できません",
    },
  },

  // 取得元 (視聴のフィルタチップ・コメントバッジ・設定で共有)
  source: {
    nicolive: {
      label: "ニコ生",
      sub: "NDGR",
      tag: "ニコ生",
      note: "ニコニコ生放送の番組に直接接続します。番組ページ URL の末尾 ID を入力します。",
    },
    "nx-jikkyo": {
      label: "NX-Jikkyo",
      sub: "互換 API",
      tag: "NX",
      note: "NX-Jikkyo (ニコニコ実況の後継互換サービス) から取得します。実況チャンネル番号を入力します。",
    },
  },

  empty: {
    title: "対応はありません",
    description: "局と取得元を対応させると、視聴画面に実況が出ます。",
  },

  card: {
    enable: "{{channel}} の実況を有効にする",
    disable: "{{channel}} の実況を停止する",
    off: "停止中",
    noAssignments: "割り当てなし",
    assignment: "{{source}} {{id}}",
    edit: "編集",
    remove: "削除",
  },

  removeDialog: {
    title: "「{{channel}}」の対応を削除しますか？",
  },

  modal: {
    titleNew: "チャンネルを追加",
    titleEdit: "割り当てを編集",
    channel: "チャンネル",
    channelPlaceholder: "選んでください",
    assignments: "取得元と ID",
    addAssignment: "取得元を追加",
    sourceLabel: "取得元",
    idLabel: "実況チャンネル ID",
    idPlaceholder: {
      nicolive: "ch2646436",
      "nx-jikkyo": "jk1",
    },
    removeAssignment: "割り当てを削除",
    error: {
      format: "ID は正しい形式で入力してください（{{count}}件）",
      duplicate: "同じ取得元・ID が重複しています（{{ids}}）",
    },
    save: "保存",
    cancel: "キャンセル",
  },
};
