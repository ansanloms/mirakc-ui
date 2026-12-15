import type { ComponentProps } from "react";
import type { LinkProps } from "@tanstack/react-router";
import type { components } from "../../lib/api/schema.d.ts";
import type { ChannelType } from "../../lib/service.ts";
import type { LiveComment } from "../../lib/live-comment.ts";
import type { CommentSourceId } from "../../../server/lib/comments/types.ts";
import type { LiveStatus } from "../../hooks/use-live-comments.ts";
import { commentSourceLabel, sortCommentSources } from "../../lib/comment-source.ts";
import WatchPlayer from "../organisms/Watch/Player.tsx";
import TabPanel from "../organisms/Watch/TabPanel.tsx";
import type { TabId } from "../organisms/Watch/TabPanel.tsx";
import SelectTab from "../organisms/Watch/SelectTab.tsx";
import type { ChannelEntry } from "../organisms/Watch/SelectTab.tsx";
import LiveCommentTab from "../organisms/Watch/LiveCommentTab.tsx";
import InfoTab from "../organisms/Watch/InfoTab.tsx";
import NowPlaying from "../organisms/Watch/NowPlaying.tsx";
import Skeleton from "../atoms/Skeleton.tsx";
import State from "../molecules/State.tsx";
import { t } from "../../locales/i18n.ts";
import styles from "./Watch.module.css";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];
type PlayerProps = ComponentProps<typeof WatchPlayer>;

/** 読み込み中の右パネルに並べる骨組みの行数。 */
const LOADING_ROWS = 6;

type Props = Pick<
  PlayerProps,
  | "streamUrl"
  | "audioTrackIndex"
  | "onAudioTrackChange"
  | "audios"
  | "quality"
  | "onQualityChange"
  | "captionVisible"
  | "onCaptionToggle"
  | "serviceSelectedAt"
> & {
  /** 局の一覧を取得中。true の間は、映像・番組情報・右パネルの位置を骨組みにする。 */
  loading?: boolean;

  /** 局の一覧の取得に失敗した。true の間は、プレイヤーとタブの代わりにエラーを出す (loading より優先)。 */
  error?: boolean;
  /** エラーの再試行。 */
  onRetry?: () => void;

  /** 視聴中の番組 / サービス。 */
  program?: Program;
  service?: Service;

  /** 現在時刻 (epoch ms)。番組の進み具合の計算に使う。データ源 (route) が注入する。 */
  now: number;

  // 番組選択タブ
  channelType: ChannelType;
  onChangeChannelType: (channelType: ChannelType) => void;
  channels: ChannelEntry[];
  activeServiceId?: number;
  onSelectService: (service: Service) => void;

  // 右パネルタブ
  tab: TabId;
  onChangeTab: (tab: TabId) => void;

  // 実況コメント
  comments: LiveComment[];
  liveStatus: LiveStatus;
  /** 購読できた取得元。 */
  liveSources: CommentSourceId[];
  /** 実況の接続を張り直す。 */
  onReconnectLive: () => void;
  /** 実況が未設定のときに開く設定画面へのリンク。 */
  settingsLinkProps: LinkProps;
};

/** 番組視聴ページ。プレイヤー + 番組情報 + 右パネル(3 タブ)。 */
export default function Watch(props: Props) {
  const { program, service } = props;

  if (props.error) {
    return (
      <div className={styles.error}>
        <State
          variant="error"
          card={false}
          title={t("watch.loadFailed")}
          description={t("common.loadFailedDescription")}
          onRetry={props.onRetry}
        />
      </div>
    );
  }

  if (props.loading) {
    return (
      <div className={styles.grid} aria-busy="true">
        <main className={styles.main}>
          <div className={styles.playerSlot}>
            <div className={styles.loadingPlayer} role="status">
              <span aria-hidden="true" className={styles.spinner} />
              <span>{t("watch.buffering.label")}</span>
            </div>
          </div>
          <div className={styles.loadingInfo}>
            <Skeleton width="40%" height="1.6rem" />
            <Skeleton width="70%" height="2.8rem" />
            <Skeleton height="0.4rem" />
          </div>
        </main>

        <div className={styles.side}>
          <TabPanel tab={props.tab} onChangeTab={props.onChangeTab}>
            <div className={styles.loadingList}>
              {Array.from({ length: LOADING_ROWS }, (_, index) => (
                <div key={index} className={styles.loadingRow}>
                  <Skeleton width="4rem" height="2.4rem" />
                  <div className={styles.loadingRowText}>
                    <Skeleton width="35%" height="1.2rem" />
                    <Skeleton width="80%" height="1.6rem" />
                  </div>
                </div>
              ))}
            </div>
          </TabPanel>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      <main className={styles.main}>
        <div className={styles.playerSlot}>
          <WatchPlayer
            streamUrl={props.streamUrl}
            audioTrackIndex={props.audioTrackIndex}
            onAudioTrackChange={props.onAudioTrackChange}
            audios={props.audios}
            quality={props.quality}
            onQualityChange={props.onQualityChange}
            captionVisible={props.captionVisible}
            onCaptionToggle={props.onCaptionToggle}
            serviceSelectedAt={props.serviceSelectedAt}
            service={service}
            comments={props.comments}
          />
        </div>
        {service && <NowPlaying service={service} program={program} now={props.now} />}
      </main>

      <div className={styles.side}>
        <TabPanel
          tab={props.tab}
          onChangeTab={props.onChangeTab}
          liveCount={
            props.liveStatus === "unconfigured" || props.liveStatus === "idle"
              ? undefined
              : props.comments.length
          }
        >
          {props.tab === "select" && (
            <SelectTab
              channelType={props.channelType}
              onChangeChannelType={props.onChangeChannelType}
              channels={props.channels}
              activeServiceId={props.activeServiceId}
              onSelect={props.onSelectService}
            />
          )}
          {props.tab === "live" && (
            <LiveCommentTab
              status={props.liveStatus}
              sources={sortCommentSources(props.liveSources).map(commentSourceLabel)}
              comments={props.comments}
              onReconnect={props.onReconnectLive}
              settingsLinkProps={props.settingsLinkProps}
            />
          )}
          {props.tab === "info" && <InfoTab program={program} service={service} now={props.now} />}
        </TabPanel>
      </div>
    </div>
  );
}
