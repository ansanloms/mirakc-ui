import type { ComponentProps, ReactNode } from "react";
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
import styles from "./Watch.module.css";

type Service = components["schemas"]["MirakurunService"];
type Program = components["schemas"]["MirakurunProgram"];
type PlayerProps = ComponentProps<typeof WatchPlayer>;

type Props = {
  // player
  streamUrl: PlayerProps["streamUrl"];
  audioTrackIndex: PlayerProps["audioTrackIndex"];
  onAudioTrackChange: PlayerProps["onAudioTrackChange"];
  audios: PlayerProps["audios"];
  quality: PlayerProps["quality"];
  onQualityChange: PlayerProps["onQualityChange"];
  captionVisible: PlayerProps["captionVisible"];
  onCaptionToggle: PlayerProps["onCaptionToggle"];
  serviceSelectedAt: PlayerProps["serviceSelectedAt"];

  /** 視聴中の番組 / サービス。 */
  program?: Program;
  service?: Service;

  /** 現在時刻 (epoch ms)。番組の進み具合の計算に使う。データ源 (route) が注入する。 */
  now: number;

  /** プレイヤーの下の番組情報を押す (番組詳細を開く)。 */
  onOpenProgramDetail?: () => void;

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

  /** 重なり (番組詳細のパネル) 用のスロット。 */
  children?: ReactNode;
};

/** 番組視聴ページ。プレイヤー + 番組情報 + 右パネル(3 タブ)。番組詳細は `children` に route が流し込む。 */
export default function Watch(props: Props) {
  const { program, service } = props;
  return (
    <>
      <div className={styles.grid}>
        <main className={styles.main}>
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
            sources={props.liveSources}
          />
          {service && (
            <NowPlaying
              service={service}
              program={program}
              now={props.now}
              onOpenDetail={program ? props.onOpenProgramDetail : undefined}
            />
          )}
        </main>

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
          {props.tab === "info" && <InfoTab program={program} />}
        </TabPanel>
      </div>
      {props.children}
    </>
  );
}
