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
    notification: {
      description: "録画の開始・終了を Discord へ通知します。",
    },
    liveComment: {
      description:
        "コメントの取得元 (ニコ生・NX-Jikkyo) を選び、各チャンネルを実況チャンネルに割り当てます。",
    },
  },
};
