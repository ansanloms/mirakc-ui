export default {
  title: "視聴",
  noProgram: "番組情報なし",
  selectService: "チャンネルを選択してください",
  loadFailed: "局の一覧を取得できませんでした",

  buffering: {
    label: "映像を準備しています",
  },

  empty: {
    title: "{{channelType}}の局がありません",
    description: "mirakc のチャンネル設定に{{channelType}}が入っていません。",
  },

  select: {
    next: "次: {{title}}",
  },

  tab: {
    select: "チャンネル",
    live: "実況",
    info: "番組情報",
  },

  live: {
    status: {
      connected: "接続中　{{sources}}",
      connecting: "接続しています",
      disconnected: "接続が切れました。再接続しています",
      failed: "接続できませんでした",
    },
    reconnect: "今すぐ再接続",
    retry: "再接続",
    idle: {
      title: "チャンネルを選ぶと実況コメントが出ます",
    },
    unconfigured: {
      title: "この局の実況は未設定です",
      description: "局と取得元の対応を設定すると、ここにコメントが出ます。",
      action: "設定を開く",
    },
    empty: {
      title: "コメントはまだありません",
      description: "届いたコメントがここに並びます。",
    },
    jumpToLatest: "最新へ",
    overlayShow: "実況コメントを表示",
    overlayHide: "実況コメントを閉じる",
  },

  caption: {
    show: "字幕 ON",
    hide: "字幕 OFF",
  },
  settings: {
    label: "音声と画質",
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
    pip: "ピクチャーインピクチャー",
    exitPip: "タブに戻す",
    screenshot: "スクリーンショット",
    pipActive: "ピクチャーインピクチャーで再生中",
  },
  error: {
    title: "映像を再生できません",
    description: "番組の信号を受信できませんでした。アンテナの接続状況や受信環境をご確認ください。",
    code: "エラーコード: {{detail}}",
    retry: "再試行",
    mseNotSupported:
      "このブラウザは Media Source Extensions に対応していないため、再生できません。",
  },
};
