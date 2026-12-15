export default {
  title: "実況コメント",
  add: "追加",

  // デフォルト設定の一括登録
  defaults: {
    button: "地域の既定値を追加",
    regionLabel: "地域",
    confirm: "既存の設定はそのまま、デフォルトを追加で登録します。",
    apply: "追加登録する",
    cancel: "キャンセル",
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
    lead: "チャンネルを選び、取得元ごとの実況チャンネル ID を割り当てます。",
    channel: "チャンネル",
    channelRequired: "必須",
    channelHint: "実況コメントを割り当てるチャンネルを選びます",
    assignments: "実況チャンネル ID",
    assignmentsOptional: "0 個以上",
    addAssignment: "割り当てを追加",
    sourceLabel: "取得元",
    idLabel: "実況チャンネル ID",
    idPlaceholder: {
      nicolive: "ch2646436",
      "nx-jikkyo": "jk1",
    },
    removeAssignment: "割り当てを削除",
    assignmentsEmpty: "割り当てがありません。「割り当てを追加」から設定します。",
    format: {
      nicolive: "ch数字",
      "nx-jikkyo": "jk数字",
    },
    error: {
      format: "ID は正しい形式で入力してください（{{count}}件）",
      duplicate: "同じ取得元・ID が重複しています（{{ids}}）",
    },
    hint: {
      nicolive:
        "例: NHK総合 → ch2646436。番組 URL https://live.nicovideo.jp/watch/ch2646436 の末尾の ID です。",
      "nx-jikkyo": "例: NHK総合 → jk1、BS11 → jk211。実況チャンネルの番号です。",
    },
    save: "追加する",
    saveEdit: "保存する",
    cancel: "キャンセル",
  },
};
