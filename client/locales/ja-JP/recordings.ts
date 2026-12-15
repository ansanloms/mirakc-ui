export default {
  title: "録画",
  tabsLabel: "録画",
  tabs: {
    schedules: "予約",
    keywords: "キーワード録画",
  },
  section: {
    upcoming: "これから",
    finished: "終了",
  },
  noName: "番組名なし",
  today: "今日",
  cancel: "取り消す",
  openProgramGuide: "番組表を開く",
  loadFailed: "予約を取得できません",
  loadFailedDescription: "mirakc に接続できませんでした。mirakc が動いているか確かめてください。",
  empty: {
    title: "予約はありません",
    description: "番組表で番組を選ぶと予約できます。",
  },
  cancelDialog: {
    title: "「{{name}}」の予約を取り消しますか？",
  },
  failedReason: {
    "start-recording-failed": "録画を開始できませんでした。",
    "io-error": "録画ファイルを書き込めませんでした。",
    "pipeline-error": "録画の処理が途中で止まりました。",
    "need-rescheduling": "放送時刻が変わり、予約し直せませんでした。",
    "program-ended": "番組がすでに終わっていました。",
    "schedule-expired": "開始時刻を過ぎていました。",
    "removed-from-epg": "番組表から番組がなくなりました。",
  },
  toast: {
    cancelled: "予約を取り消しました",
    cancelFailed: "予約を取り消せませんでした",
  },
};
