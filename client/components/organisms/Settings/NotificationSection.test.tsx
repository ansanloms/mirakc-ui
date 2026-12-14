import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import NotificationSection from "./NotificationSection.tsx";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../../../../server/lib/notification-settings.ts";
import { t } from "../../../locales/i18n.ts";

function setup(override: Partial<Parameters<typeof NotificationSection>[0]> = {}) {
  const props = {
    settings: DEFAULT_NOTIFICATION_SETTINGS,
    saving: false,
    testing: false,
    onSave: vi.fn(() => Promise.resolve()),
    onTestDiscord: vi.fn(() => Promise.resolve()),
    onToast: vi.fn(),
    ...override,
  };
  return { ...render(<NotificationSection {...props} />), props };
}

function discordUrlInput() {
  return screen.getByPlaceholderText<HTMLInputElement>(t("notification.discord.urlPlaceholder"));
}

function saveButton() {
  return screen.getByText(t("notification.save")).closest("button")!;
}

const WEBHOOK = "https://discord.com/api/webhooks/123456789012345678/abc";

describe("NotificationSection", () => {
  it("節の見出し・Discord/イベントの各カードを描画する", () => {
    setup();
    expect(screen.getByRole("heading", { name: t("notification.title") })).toBeTruthy();
    expect(screen.getByText(t("notification.discord.title"))).toBeTruthy();
    expect(screen.getByText(t("notification.events.title"))).toBeTruthy();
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

  it("保存成功で onSave に trim 済みの値が渡り onToast が呼ばれる", async () => {
    const { props } = setup();
    fireEvent.change(discordUrlInput(), { target: { value: ` ${WEBHOOK} ` } });
    fireEvent.click(saveButton());

    // form.handleSubmit は非同期。onToast を待てば onSave は呼び出し済み。
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.saved"), "success"),
    );
    expect(props.onSave).toHaveBeenCalledWith({
      ...DEFAULT_NOTIFICATION_SETTINGS,
      discordWebhookUrl: WEBHOOK,
    });
  });

  it("保存失敗で失敗の onToast が呼ばれる", async () => {
    const { props } = setup({ onSave: vi.fn(() => Promise.reject(new Error("ng"))) });
    fireEvent.change(discordUrlInput(), { target: { value: WEBHOOK } });
    fireEvent.click(saveButton());
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.saveFailed"), "error"),
    );
  });

  it("テスト送信が成功すると onToast が呼ばれる", async () => {
    const { props } = setup({
      settings: {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        discordWebhookUrl: WEBHOOK,
        onStart: true,
      },
    });
    fireEvent.click(screen.getByText(t("notification.discord.test")).closest("button")!);
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.testSent"), "success"),
    );
  });

  it("テスト送信が失敗すると失敗の onToast が呼ばれる", async () => {
    const { props } = setup({
      settings: {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        discordWebhookUrl: WEBHOOK,
        onStart: true,
      },
      onTestDiscord: vi.fn(() => Promise.reject(new Error("ng"))),
    });
    fireEvent.click(screen.getByText(t("notification.discord.test")).closest("button")!);
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.testFailed"), "error"),
    );
  });
});
