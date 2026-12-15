export default {
  title: "視聴",
  watch: "視聴する",
  loading: "プレイヤーを準備しています",
  noProgram: "番組情報なし",
  selectService: "チャンネルを選択してください",

  buffering: {
    receiving: "{{name}} を受信中",
    receivingUnknown: "受信中",
  },

  empty: {
    title: "{{channelType}}の局がありません",
    description: "mirakc のチャンネル設定に{{channelType}}が入っていません。",
  },

  tab: {
    select: "チャンネル",
    live: "実況",
  },

  nowPlaying: {
    open: "番組の詳細を開く",
  },

  live: {
    placeholder: "コメントを入力…",
    send: "送信",
    disconnected: "実況は未接続です",
    jumpToLatest: "最新のコメントへ",
    overlayShow: "実況コメントを表示",
    overlayHide: "実況コメントを閉じる",
  },

  caption: {
    label: "字幕",
    show: "字幕 ON",
    hide: "字幕 OFF",
  },
  audio: {
    label: "音声",
    main: "主音声",
    sub: "副音声",
  },
  quality: {
    label: "画質",
  },
  player: {
    mute: "ミュート",
    unmute: "ミュート解除",
    volume: "音量",
    fullscreen: "フルスクリーン",
    exitFullscreen: "フルスクリーン解除",
  },
  error: {
    title: "受信エラーが発生しました",
    description: "番組の信号を受信できませんでした。アンテナの接続状況や受信環境をご確認ください。",
    code: "エラーコード: {{detail}}",
    retry: "再試行",
    mseNotSupported:
      "このブラウザは Media Source Extensions に対応していないため、再生できません。",
    playback: "再生中にエラーが発生しました。",
  },
};
