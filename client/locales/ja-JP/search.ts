export default {
  title: "番組検索",
  label: "番組を検索",
  back: "番組表へ戻る",
  today: "今日",
  prompt: {
    title: "番組名を入力して検索します",
    description: "今後 7 日の番組表から探します。",
  },
  filter: {
    label: "検索の対象",
    all: "すべて",
    reserved: "録画予約",
  },
  reserved: {
    empty: {
      title: "録画の予約はありません",
      description: "予約した番組と、録画が終わった番組がここに並びます。",
    },
    noResults: {
      title: "「{{query}}」に一致する予約はありません",
      description: "予約した番組と、録画が終わった番組を探しました。",
    },
  },
  loadFailed: "検索結果を取得できません",
  loadFailedDescription: "mirakc に接続できませんでした。mirakc が動いているか確かめてください。",
  noResults: {
    title: "「{{query}}」に一致する番組はありません",
    description: "今後 7 日の番組表を探しました。",
  },
  summary: "「{{query}}」に一致する番組 {{num}} 件 (今後 7 日)",
  addKeyword: "「{{query}}」をキーワード録画にする",
};
