export default {
  title: "設定",
  lead: "録画と通知に関する設定画面の一覧です。",
  display: {
    title: "表示",
    theme: "配色",
    themeOptions: {
      auto: "自動",
      light: "ライト",
      dark: "ダーク",
    },
  },
  cards: {
    keyword: {
      description:
        "キーワードに一致する番組を自動で録画予約します。期間・チャンネル・ジャンルで絞り込みできます。",
    },
    notification: {
      description: "録画の開始・終了を Discord へ通知します。",
    },
    liveComment: {
      description:
        "コメントの取得元 (ニコ生・NX-Jikkyo) を選び、各チャンネルを実況チャンネルに割り当てます。",
    },
  },
};
