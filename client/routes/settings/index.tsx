import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { t } from "../../locales/i18n.ts";
import { useColorScheme } from "../../hooks/use-color-scheme.ts";
import SettingsTemplate from "../../components/templates/Settings.tsx";

export const Route = createFileRoute("/settings/")({
  component: SettingsPage,
});

/** 設定ポータル。各設定画面 (/settings/*) への入口。 */
function SettingsPage() {
  const navigate = useNavigate();
  const [colorScheme, setColorScheme] = useColorScheme();

  useEffect(() => {
    document.title = t("settings.title");
  }, []);

  return (
    <SettingsTemplate
      onOpenKeywords={() => navigate({ to: "/settings/keywords" })}
      onOpenNotification={() => navigate({ to: "/settings/notification" })}
      onOpenLiveComments={() => navigate({ to: "/settings/live-comments" })}
      colorScheme={colorScheme}
      onColorSchemeChange={setColorScheme}
    />
  );
}
