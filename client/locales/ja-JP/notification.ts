export default {
  title: "通知設定",
  subtitle: "録画イベントを Discord で通知します。",
  lead: "録画の開始・終了などを Discord のチャンネルへ送信します。通知を受け取りたいイベントを有効にしてください。",
  loading: "通知設定を読み込んでいます",
  settings: "設定へ",
  epg: "番組表へ",
  discord: {
    title: "Discord",
    description: "通知の送信先 Webhook",
    url: "Discord の Webhook URL",
    urlPlaceholder: "https://discord.com/api/webhooks/...",
    urlHint:
      "チャンネル設定 → 連携サービス → ウェブフック で発行した URL を入力します（空欄の間は通知を送信しません）",
    urlInvalid: "Discord の Webhook URL を入力してください",
    urlRequired: "通知を送信するには Discord の Webhook URL が必要です",
    test: "Discord にテスト送信",
  },
  events: {
    title: "通知先",
    description: "通知を受け取る録画イベント",
    items: {
      onSchedule: {
        label: "録画登録",
        description: "録画予約が登録されたときに通知します",
      },
      onStart: {
        label: "録画開始",
        description: "録画が始まったときに通知します",
      },
      onEnd: {
        label: "録画終了",
        description: "録画が完了したときに通知します",
      },
      onFail: {
        label: "録画失敗",
        description: "録画に失敗したときに通知します",
      },
      onRemove: {
        label: "録画削除",
        description: "録画予約が削除されたときに通知します",
      },
    },
    none: "すべてオフの場合、通知は送信されません。",
  },
  save: "保存する",
  dirty: "未保存の変更があります",
  toast: {
    saved: "通知設定を保存しました",
    saveFailed: "通知設定の保存に失敗しました",
    testSent: "テスト通知を送信しました",
    testFailed: "テスト通知の送信に失敗しました",
  },
};
