# 実装・運用の知見

## React / TanStack の hook 規約

- サーバー状態は `$api.useQuery`・`$api.useMutation`（TanStack Query, `client/lib/api/client.ts`）で扱う。分岐には `{ data, isPending, isError, error }` を使う。自前の loading・initialized フラグは持たない。mutation 後の再取得は `queryClient.invalidateQueries({ queryKey: ["get", "/x"] })`。
- URL 状態は TanStack Router の `validateSearch` + `useNavigate` に寄せる。`history.pushState` の手書きはしない。
- 非同期初期化の stale closure 対策には `useRef` を使う。`client/components/organisms/Watch/useStreamPlayer.ts` の mpegts・aribb24 初期化では `destroyed` フラグと ref で cleanup タイミングを管理する。React StrictMode の double-effect（effect が 2 回走る）に注意し、cleanup を冪等にする。

## 子プロセスの管理 (stream を Response に流す場合)

`node:child_process` の `spawn()` で子プロセスを起動し、その stdout を `new Response(...)` の body に渡す構成では、client が接続を切っても子プロセスが残る問題に注意。ffmpeg 等はバッファが埋まって stdout に書けなくなると backpressure でブロックし、プロセスがゾンビ化する。

以下 6 経路から冪等な `cleanup(reason)` を発火させる（`cleanup` の実装は `server/routes/transcode.ts`、子プロセスの起動と SIGTERM → SIGKILL は `server/lib/child-process.ts`）。

1. `c.req.raw.signal` の `abort` イベント (client 切断)
2. `childA.status` resolve (子プロセス終了。`status` は `exit` イベントから作った Promise)
3. `childB.status` resolve (もう一方の子プロセス終了)
4. 上流パイプの `.pipeTo(...).catch(...)` 経路
5. Response body を自前の `ReadableStream` でラップし `UnderlyingSource.cancel` を拾う
6. Response body へ流す ffmpeg の stdout の読み取りエラー (`pull` の `catch`。client の切断で起きたものは 5 が処理済み)

HEAD 要求では配信用の ffmpeg・tsreadex を起動しない。Hono は HEAD を GET の handler に回し、応答の body を読まず cancel もしないので、上の経路が 1 つも走らずに子プロセスが残るため。HEAD は mirakc に問い合わせないので、サービスが無い場合や mirakc の障害は HEAD では分からない。エンコーダの検出 (probe。timeout 付きで終わる) は HEAD でも GET と同じく走り、初回や検出に失敗した後は ffmpeg を起動する。`MIRAKC_URL` が不正な場合は GET と同じく 502 を、使えるエンコーダが無い場合は GET と同じく 503 を返す。

`cleanup` は SIGTERM を送り、3 秒後に生存していたら SIGKILL。

`stderr` は `pipe` にして必ずログに出力すること。`ignore` だと障害解析ができない。

`spawn()` の起動失敗 (コマンドが無い等) は例外ではなく `error` イベントで届く。受け手が無いとプロセス全体が落ちるので、必ず受ける。stdin への書き込みで起きる EPIPE も同じ。

## 外部エンコーダを実 probe で検出する

`ffmpeg -encoders` の文字列一致はデバイス有無を判定できないので誤検出する (Debian の ffmpeg pkg は `h264_v4l2m2m` をビルド済み。ただし `/dev/video*` が無ければ使えない)。

対処: 実エンコードテストを 5 秒程度の timeout 付きで走らせ、exit code で判定する。コマンドは `ffmpeg -f lavfi -i color=... -c:v <encoder> -frames:v 10 -f null -` のような形にする。検出に失敗した結果 (`null`) はキャッシュしない。プロセス内で ffmpeg 再インストール等の復旧余地を残すためである。

## mirakc まわりの運用知見

- `/api/services/:id/stream?decode=1` は MPEG-2 Video のまま。ブラウザ (MSE・WebCodecs) では再生できないので、H.264 などへのトランスコード層を挟む必要がある。
- mirakc の `post-filters` はリクエストごとにクエリで指定するので他クライアント (EPGStation 等) に影響しない。
- tsreadex は ARIB 字幕 PES を ID3 timed-metadata に変換するツール。`aribb24.js` は mpegts.js の `TIMED_ID3_METADATA_ARRIVED` だけでなく `PES_PRIVATE_DATA_ARRIVED` 経由でも字幕を受けられる。そのため、tsreadex 無しでも描画できる可能性がある (要実機検証)。

## Raspberry Pi 5 特有

- **H.264 HW encoder 非搭載** (BCM2712 から削除)。Pi 4 までは `h264_v4l2m2m` が使えたが、Pi 5 では encode・decode ともに CPU 処理になる。
- libx264 `-preset ultrafast -tune zerolatency` で 720p リアルタイム 1 ストリームは実用、1080p は 1〜2 ストリームが限度。
- `/dev/video*` が存在しても encoder として使えない点に注意 (Pi 4 前提の検出ロジックを使い回すと誤判定する)。

## Git 運用

- PR ブランチを main と同期するときは rebase ではなく merge commit で十分。理由: CI の synchronize が自動再走する。

## 動作確認

型チェック・lint・ユニットテストは UI とストリームの挙動までは見ない。UI・ストリームの挙動を変えたら、ブラウザで目視する。

- リモート環境 (Raspberry Pi 等) で開発する場合は、`VITE_ALLOWED_HOSTS` を設定して `http://<host>:5173/` を開く。
- tsreadex・ffmpeg・encoder-probe の stderr は、サーバログに `[tsreadex]`・`[ffmpeg]`・`[encoder-probe <name>]` のプレフィックス付きで出る。
- client の切断後に `pgrep -af 'ffmpeg|tsreadex'` で子プロセスが残っていたら、cleanup が子プロセスを終了できていない。

## 既知の制限

- 視聴ページでは、デフォルト値（audioTrack=0・quality=`defaultQuality`・caption=true）も URL クエリに出力される。気になる場合は TanStack Router の `stripSearchParams` の導入を検討する。
- アクセシビリティ（クリッカブル div 等）の棚卸しは [issue #19](https://github.com/ansanloms/mirakc-ui/issues/19)。Modal の閉じボタンと Watch/ServiceItem は button 化、Program/Table のセルは role="button" + キーボード対応（Enter/Space）に是正済み。残りは継続課題。
