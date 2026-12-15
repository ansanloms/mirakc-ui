import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import NotificationSection from "./NotificationSection.tsx";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../../../../server/lib/notification-settings.ts";
import { t } from "../../../locales/i18n.ts";

const WEBHOOK = "https://discord.com/api/webhooks/123456789012345678/abc";
const SAVED = { ...DEFAULT_NOTIFICATION_SETTINGS, discordWebhookUrl: WEBHOOK, onStart: true };

function setup(override: Partial<Parameters<typeof NotificationSection>[0]> = {}) {
  const props = {
    settings: SAVED,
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

function eventSwitch(key: "onSchedule" | "onStart" | "onEnd" | "onFail" | "onRemove") {
  return screen.getByRole<HTMLButtonElement>("switch", {
    name: t(`notification.events.items.${key}.label`),
  });
}

describe("NotificationSection", () => {
  it("節の見出し・Discord/イベントの各カードを描画する", () => {
    setup();
    expect(screen.getByRole("heading", { name: t("notification.title") })).toBeTruthy();
    expect(screen.getByText(t("notification.discord.title"))).toBeTruthy();
    expect(screen.getByText(t("notification.events.title"))).toBeTruthy();
  });

  it("スイッチは保存済みの設定をそのまま描く", () => {
    setup();
    expect(eventSwitch("onStart").getAttribute("aria-checked")).toBe("true");
    expect(eventSwitch("onEnd").getAttribute("aria-checked")).toBe("false");
  });

  it("スイッチを切り替えると、保存済みの URL とそのイベントだけを変えた値で onSave が呼ばれる", async () => {
    const { props } = setup();
    // URL の下書きが変わっていても、下書きは送らない。
    fireEvent.change(discordUrlInput(), { target: { value: "https://example.com/draft" } });
    fireEvent.click(eventSwitch("onEnd"));

    expect(props.onSave).toHaveBeenCalledWith({ ...SAVED, onEnd: true });
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.enabled"), "success"),
    );
  });

  it("スイッチを OFF にすると停止のトーストが出る", async () => {
    const { props } = setup();
    fireEvent.click(eventSwitch("onStart"));
    expect(props.onSave).toHaveBeenCalledWith({ ...SAVED, onStart: false });
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.disabled"), "success"),
    );
  });

  it("スイッチの保存が失敗すると失敗のトーストが出て、スイッチは保存済みのまま", async () => {
    const { props } = setup({ onSave: vi.fn(() => Promise.reject(new Error("ng"))) });
    fireEvent.click(eventSwitch("onEnd"));
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("common.toast.toggleFailed"), "error"),
    );
    expect(eventSwitch("onEnd").getAttribute("aria-checked")).toBe("false");
    expect(eventSwitch("onEnd").disabled).toBe(false);
  });

  it("スイッチの保存中は、すべてのスイッチと「保存」が押せない", async () => {
    let done: () => void = () => {};
    const { props } = setup({ onSave: vi.fn(() => new Promise<void>((r) => (done = r))) });
    fireEvent.change(discordUrlInput(), { target: { value: `${WEBHOOK}x` } });
    fireEvent.click(eventSwitch("onEnd"));

    expect(eventSwitch("onEnd").disabled).toBe(true);
    expect(eventSwitch("onFail").disabled).toBe(true);
    expect(saveButton().disabled).toBe(true);

    done();
    await vi.waitFor(() => expect(props.onToast).toHaveBeenCalled());
    expect(eventSwitch("onEnd").disabled).toBe(false);
  });

  it("保存中 (saving) のあいだもスイッチは押せない", () => {
    setup({ saving: true });
    expect(eventSwitch("onEnd").disabled).toBe(true);
  });

  it("保存済みの URL が空ならスイッチが無効で、注記が出る", () => {
    const { props } = setup({ settings: DEFAULT_NOTIFICATION_SETTINGS });
    expect(screen.getByText(t("notification.events.needUrl"))).toBeTruthy();
    expect(eventSwitch("onStart").disabled).toBe(true);
    fireEvent.click(eventSwitch("onStart"));
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("保存済みの URL があれば、注記は出ずスイッチは有効", () => {
    setup();
    expect(screen.queryByText(t("notification.events.needUrl"))).toBeNull();
    expect(eventSwitch("onEnd").disabled).toBe(false);
  });

  it("下書きが保存済みと同じなら「保存」は押せず、変えると押せる", () => {
    setup();
    expect(saveButton().disabled).toBe(true);
    fireEvent.change(discordUrlInput(), { target: { value: `${WEBHOOK}x` } });
    expect(saveButton().disabled).toBe(false);
    // 前後の空白だけの違いは変更に数えない。
    fireEvent.change(discordUrlInput(), { target: { value: ` ${WEBHOOK} ` } });
    expect(saveButton().disabled).toBe(true);
  });

  it("不正な Discord Webhook URL はエラーを出し保存できない", () => {
    setup();
    fireEvent.change(discordUrlInput(), {
      target: { value: "https://example.com/not-a-webhook" },
    });
    expect(screen.getByText(t("notification.discord.urlInvalid"))).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
  });

  it("イベントが ON の間に URL を空にすると、必須のエラーが出て保存できない", () => {
    setup();
    fireEvent.change(discordUrlInput(), { target: { value: "" } });
    expect(screen.getByText(t("notification.discord.urlRequired"))).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
  });

  it("イベントがすべて OFF なら URL を空にして保存できる", () => {
    setup({ settings: { ...SAVED, onStart: false } });
    fireEvent.change(discordUrlInput(), { target: { value: "" } });
    expect(screen.queryByText(t("notification.discord.urlRequired"))).toBeNull();
    expect(saveButton().disabled).toBe(false);
  });

  it("保存すると、イベントは保存済みのまま URL だけ変えた値 (trim 済み) で onSave が呼ばれ、成功のトーストが出る", async () => {
    const { props } = setup();
    const next = "https://discord.com/api/webhooks/111111111111111111/def";
    fireEvent.change(discordUrlInput(), { target: { value: ` ${next} ` } });
    fireEvent.click(saveButton());

    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.saved"), "success"),
    );
    expect(props.onSave).toHaveBeenCalledWith({ ...SAVED, discordWebhookUrl: next });
  });

  it("保存して設定が取得し直されると、「保存」は押せない状態に戻り、入力欄の値は残る", async () => {
    const { props, rerender } = setup();
    const next = "https://discord.com/api/webhooks/111111111111111111/def";
    fireEvent.change(discordUrlInput(), { target: { value: next } });
    expect(saveButton().disabled).toBe(false);
    fireEvent.click(saveButton());
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.saved"), "success"),
    );

    rerender(<NotificationSection {...props} settings={{ ...SAVED, discordWebhookUrl: next }} />);
    expect(saveButton().disabled).toBe(true);
    expect(discordUrlInput().value).toBe(next);
  });

  it("設定が取得し直されると、スイッチは新しい値を描く", () => {
    const { props, rerender } = setup();
    expect(eventSwitch("onEnd").getAttribute("aria-checked")).toBe("false");
    expect(eventSwitch("onStart").getAttribute("aria-checked")).toBe("true");

    rerender(
      <NotificationSection {...props} settings={{ ...SAVED, onEnd: true, onStart: false }} />,
    );
    expect(eventSwitch("onEnd").getAttribute("aria-checked")).toBe("true");
    expect(eventSwitch("onStart").getAttribute("aria-checked")).toBe("false");
  });

  it("保存が失敗すると失敗のトーストが出る", async () => {
    const { props } = setup({ onSave: vi.fn(() => Promise.reject(new Error("ng"))) });
    fireEvent.change(discordUrlInput(), { target: { value: `${WEBHOOK}x` } });
    fireEvent.click(saveButton());
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.saveFailed"), "error"),
    );
  });

  it("Discord のテスト送信は下書きの URL で onTestDiscord に渡る", () => {
    const { props } = setup();
    const draft = "https://discord.com/api/webhooks/222222222222222222/ghi";
    fireEvent.change(discordUrlInput(), { target: { value: draft } });
    fireEvent.click(screen.getByText(t("notification.discord.test")).closest("button")!);
    expect(props.onTestDiscord).toHaveBeenCalledWith({ webhookUrl: draft });
  });

  it("テスト送信が成功すると onToast が呼ばれる", async () => {
    const { props } = setup();
    fireEvent.click(screen.getByText(t("notification.discord.test")).closest("button")!);
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.testSent"), "success"),
    );
  });

  it("テスト送信が失敗すると失敗の onToast が呼ばれる", async () => {
    const { props } = setup({ onTestDiscord: vi.fn(() => Promise.reject(new Error("ng"))) });
    fireEvent.click(screen.getByText(t("notification.discord.test")).closest("button")!);
    await vi.waitFor(() =>
      expect(props.onToast).toHaveBeenCalledWith(t("notification.toast.testFailed"), "error"),
    );
  });
});
