import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSelectWatchService } from "../../hooks/use-select-watch-service.ts";
import { defaultWatchSearch } from "../../lib/watch-search.ts";
import { t } from "../../locales/i18n.ts";
import Watch from "../../islands/Watch.tsx";

export const Route = createFileRoute("/watch/")({
  component: WatchIndexPage,
});

function WatchIndexPage() {
  const onSelectService = useSelectWatchService();

  useEffect(() => {
    document.title = t("watch.title");
  }, []);

  // サービス未選択の状態。サービスリストから選ぶと /watch/$serviceId へ遷移する。
  return (
    <Watch
      audioTrackIndex={defaultWatchSearch.audioTrack}
      quality={defaultWatchSearch.quality}
      captionVisible={defaultWatchSearch.caption}
      serviceSelectedAt={0}
      onSelectService={onSelectService}
      onAudioTrackChange={() => {}}
      onQualityChange={() => {}}
      onCaptionToggle={() => {}}
    />
  );
}
