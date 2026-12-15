import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSelectWatchService } from "../../hooks/use-select-watch-service.ts";
import { parseWatchSearch } from "../../lib/watch-search.ts";
import { t } from "../../locales/i18n.ts";
import Watch from "../../islands/Watch.tsx";

export const Route = createFileRoute("/watch/$serviceId")({
  // audioTrack / quality / caption を型付き search param として検証する。
  // 旧 routes/watch/[serviceId].tsx の GET パラメータ処理がこれに置き換わる。
  validateSearch: parseWatchSearch,
  component: WatchServicePage,
});

function WatchServicePage() {
  const { serviceId } = Route.useParams();
  const { audioTrack, quality, caption } = Route.useSearch();
  const navigate = Route.useNavigate();
  const location = useLocation();
  const onSelectService = useSelectWatchService();

  useEffect(() => {
    document.title = t("watch.title");
  }, []);

  // リスト選択由来の遷移のみ history state に selected:true が乗る。直リンク
  // (state 無し) は muted のまま autoplay を通すため serviceSelectedAt=0 にする。
  const gesture = location.state.selected ?? false;
  const sid = Number(serviceId);

  return (
    <Watch
      serviceId={sid}
      audioTrackIndex={audioTrack}
      quality={quality}
      captionVisible={caption}
      serviceSelectedAt={gesture ? sid : 0}
      onSelectService={onSelectService}
      onAudioTrackChange={(index) =>
        navigate({ search: (prev) => ({ ...prev, audioTrack: index }) })
      }
      onQualityChange={(q) => navigate({ search: (prev) => ({ ...prev, quality: q }) })}
      onCaptionToggle={() => navigate({ search: (prev) => ({ ...prev, caption: !prev.caption }) })}
    />
  );
}
