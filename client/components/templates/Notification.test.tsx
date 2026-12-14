import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Notification from "./Notification.tsx";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../../../server/lib/notification-settings.ts";
import { t } from "../../locales/i18n.ts";

function setup(override: Partial<Parameters<typeof Notification>[0]> = {}) {
  const props = {
    status: "ready" as const,
    onRetry: vi.fn(),
    settings: DEFAULT_NOTIFICATION_SETTINGS,
    saving: false,
    testing: false,
    onSave: vi.fn(() => Promise.resolve()),
    onTestDiscord: vi.fn(() => Promise.resolve()),
    onBackToSettings: vi.fn(),
    onOpenWatch: vi.fn(),
    onBack: vi.fn(),
    ...override,
  };
  return { ...render(<Notification {...props} />), props };
}

function discordUrlInput() {
  return screen.getByPlaceholderText<HTMLInputElement>(t("notification.discord.urlPlaceholder"));
}

function saveButton() {
  return screen.getByText(t("notification.save")).closest("button")!;
}

const WEBHOOK = "https://discord.com/api/webhooks/123456789012345678/abc";

describe("Notification template", () => {
  it("タイトル・リード文・Discord/イベントの各カードを描画する", () => {
    setup();
    expect(screen.getAllByText(t("notification.title")).length).toBeGreaterThan(0);
    expect(screen.getByText(t("notification.lead"))).toBeTruthy();
    expect(screen.getByText(t("notification.discord.title"))).toBeTruthy();
    expect(screen.getByText(t("notification.events.title"))).toBeTruthy();
  });

  it("loading は見出しを出して入力欄を骨組みにする", () => {
    setup({ status: "loading", settings: undefined });
    expect(screen.getByText(t("notification.lead"))).toBeTruthy();
    expect(screen.getByRole("status", { name: t("common.loading") })).toBeTruthy();
    expect(screen.queryByPlaceholderText(t("notification.discord.urlPlaceholder"))).toBeNull();
    expect(screen.queryByText(t("notification.save"))).toBeNull();
  });

  it("error は入力欄と保存を出さず、再試行で onRetry が発火する", () => {
    const { props } = setup({ status: "error", settings: undefined });
    expect(screen.getByRole("alert").textContent).toContain(t("notification.loadFailed"));
    expect(screen.queryByPlaceholderText(t("notification.discord.urlPlaceholder"))).toBeNull();
    expect(screen.queryByText(t("notification.save"))).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: t("common.retry") }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("変更が無ければ保存不可、変更で dirty ピルが出る", () => {
    setup();
    expect(saveButton().disabled).toBe(true);
    expect(screen.queryByText(t("notification.dirty"))).toBeNull();

    fireEvent.change(discordUrlInput(), { target: { value: WEBHOOK } });
    expect(screen.getByText(t("notification.dirty"))).toBeTruthy();
    expect(saveButton().disabled).toBe(false);
  });

  it("イベント有効で URL 空なら必須エラーで保存できない", () => {
    setup();
    fireEvent.click(
      screen.getByRole("switch", {
        name: t("notification.events.items.onStart.label"),
      }),
    );
    expect(screen.getByText(t("notification.discord.urlRequired"))).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
  });

  it("新イベント (録画失敗) のトグルだけでも URL 必須になる", () => {
    setup();
    fireEvent.click(
      screen.getByRole("switch", {
        name: t("notification.events.items.onFail.label"),
      }),
    );
    expect(screen.getByText(t("notification.discord.urlRequired"))).toBeTruthy();
  });

  it("Discord Webhook を入力すれば保存できる", () => {
    setup();
    fireEvent.click(
      screen.getByRole("switch", {
        name: t("notification.events.items.onStart.label"),
      }),
    );
    // Webhook URL 空 + イベント有効 → この時点では必須エラー。
    expect(saveButton().disabled).toBe(true);

    fireEvent.change(discordUrlInput(), { target: { value: WEBHOOK } });
    // Webhook URL を入れれば必須エラーは消えて保存できる。
    expect(screen.queryByText(t("notification.discord.urlRequired"))).toBeNull();
    expect(saveButton().disabled).toBe(false);
  });

  it("不正な Discord Webhook URL はエラーを出し保存できない", () => {
    setup();
    fireEvent.change(discordUrlInput(), {
      target: { value: "https://example.com/not-a-webhook" },
    });
    expect(screen.getByText(t("notification.discord.urlInvalid"))).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
  });

  it("Discord のテスト送信が onTestDiscord に渡る", () => {
    const { props } = setup({
      settings: {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        discordWebhookUrl: WEBHOOK,
        onStart: true,
      },
    });
    fireEvent.click(screen.getByText(t("notification.discord.test")).closest("button")!);
    expect(props.onTestDiscord).toHaveBeenCalledWith({ webhookUrl: WEBHOOK });
  });

  it("保存成功で onSave に trim 済みの値が渡りトーストが出る", async () => {
    const { props } = setup();
    fireEvent.change(discordUrlInput(), { target: { value: ` ${WEBHOOK} ` } });
    fireEvent.click(saveButton());

    // form.handleSubmit は非同期。トースト表示を待てば onSave は呼び出し済み。
    expect(await screen.findByText(t("notification.toast.saved"))).toBeTruthy();
    expect(props.onSave).toHaveBeenCalledWith({
      ...DEFAULT_NOTIFICATION_SETTINGS,
      discordWebhookUrl: WEBHOOK,
    });
  });

  it("保存失敗で失敗トーストが出る", async () => {
    setup({ onSave: vi.fn(() => Promise.reject(new Error("ng"))) });
    fireEvent.change(discordUrlInput(), { target: { value: WEBHOOK } });
    fireEvent.click(saveButton());
    expect(await screen.findByText(t("notification.toast.saveFailed"))).toBeTruthy();
  });

  it("テスト送信が成功するとトーストが出る", async () => {
    setup({
      settings: {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        discordWebhookUrl: WEBHOOK,
        onStart: true,
      },
    });
    fireEvent.click(screen.getByText(t("notification.discord.test")).closest("button")!);
    expect(await screen.findByText(t("notification.toast.testSent"))).toBeTruthy();
  });

  it("番組表へ戻るリンクで onBack が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("notification.epg")));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("設定へ戻るリンクで onBackToSettings が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("notification.settings")));
    expect(props.onBackToSettings).toHaveBeenCalledTimes(1);
  });

  it("視聴画面へのリンクで onOpenWatch が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByLabelText(t("watch.open")));
    expect(props.onOpenWatch).toHaveBeenCalledTimes(1);
  });
});
