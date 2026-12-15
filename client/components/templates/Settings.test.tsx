import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Settings from "./Settings.tsx";
import { useShowToast } from "../../hooks/use-toast.ts";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../../../server/lib/notification-settings.ts";
import { sampleChannelGroups } from "../../lib/fixtures.ts";
import { t } from "../../locales/i18n.ts";

type Props = Parameters<typeof Settings>[0];

function makeProps(override: Partial<Props> = {}): Props {
  return {
    display: { colorScheme: "auto" as const, onColorSchemeChange: vi.fn() },
    notification: {
      status: "ready" as const,
      onRetry: vi.fn(),
      settings: DEFAULT_NOTIFICATION_SETTINGS,
      saving: false,
      testing: false,
      onSave: vi.fn(() => Promise.resolve()),
      onTestDiscord: vi.fn(() => Promise.resolve()),
    },
    liveComment: {
      status: "ready" as const,
      onRetry: vi.fn(),
      mappings: [
        {
          id: "a",
          channel: "26",
          assignments: [{ source: "nx-jikkyo" as const, channelId: "jk1" }],
          enabled: true,
          createdAt: 0,
        },
      ],
      channels: sampleChannelGroups,
      regions: [{ id: "kanto", label: "関東" }],
      onApplyDefaults: vi.fn(() => Promise.resolve({ added: 1, failed: false })),
      onAdd: vi.fn(),
      onEdit: vi.fn(),
      onToggle: vi.fn(() => Promise.resolve()),
      onRemove: vi.fn(() => Promise.resolve()),
    },
    ...override,
  };
}

function setup(override: Partial<Props> = {}) {
  const props = makeProps(override);
  return { ...render(<Settings {...props} />), props };
}

const notificationInput = () =>
  screen.queryByPlaceholderText(t("notification.discord.urlPlaceholder"));

describe("Settings template", () => {
  it("ready は 表示・通知・実況コメントの順に 3 つの節を並べ、ページの題は出さない", () => {
    setup();
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings.indexOf(t("settings.display.title"))).toBeLessThan(
      headings.indexOf(t("notification.title")),
    );
    expect(headings.indexOf(t("notification.title"))).toBeLessThan(
      headings.indexOf(t("liveComment.title")),
    );
    expect(screen.queryByRole("heading", { name: t("settings.title") })).toBeNull();
  });

  it("テーマを選ぶと onColorSchemeChange が発火する", () => {
    const { props } = setup();
    fireEvent.click(screen.getByRole("button", { name: t("settings.display.themeOptions.dark") }));
    expect(props.display.onColorSchemeChange).toHaveBeenCalledWith("dark");
  });

  it("両方 loading は節の見出しを出し、中身を骨組みにする。status は節ごとに 1 つで名前が違う", () => {
    setup({
      notification: { status: "loading", onRetry: vi.fn() },
      liveComment: { status: "loading", onRetry: vi.fn() },
    });
    expect(screen.getAllByRole("status")).toHaveLength(2);
    expect(screen.getByRole("status", { name: t("settings.notificationLoading") })).toBeTruthy();
    expect(screen.getByRole("status", { name: t("settings.liveCommentLoading") })).toBeTruthy();
    for (const title of [
      t("settings.display.title"),
      t("notification.title"),
      t("liveComment.title"),
    ]) {
      expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    }
    expect(notificationInput()).toBeNull();
    expect(screen.queryByText(t("liveComment.add"))).toBeNull();
  });

  it("loading でもテーマを切り替えられ、操作できる節は status に入らない", () => {
    const { props } = setup({
      notification: { status: "loading", onRetry: vi.fn() },
      liveComment: { status: "loading", onRetry: vi.fn() },
    });
    const button = screen.getByRole("button", { name: t("settings.display.themeOptions.dark") });
    for (const status of screen.getAllByRole("status")) {
      expect(status.contains(button)).toBe(false);
    }
    fireEvent.click(button);
    expect(props.display.onColorSchemeChange).toHaveBeenCalledWith("dark");
  });

  it("通知が ready で実況コメントが loading・error でも、通知の節は出て操作できる", () => {
    for (const status of ["loading", "error"] as const) {
      const { unmount } = setup({ liveComment: { status, onRetry: vi.fn() } });
      const input = notificationInput() as HTMLInputElement;
      expect(input).toBeTruthy();
      fireEvent.change(input, { target: { value: "https://discord.com/api/webhooks/1/x" } });
      expect(input.value).toBe("https://discord.com/api/webhooks/1/x");
      unmount();
    }
  });

  it("通知が loading・error で実況コメントが ready でも、実況コメントの節は出て操作できる", () => {
    for (const status of ["loading", "error"] as const) {
      const onAdd = vi.fn();
      const base = makeProps();
      const { unmount } = render(
        <Settings
          {...base}
          notification={{ status, onRetry: vi.fn() }}
          liveComment={{
            ...(base.liveComment as { status: "ready" } & typeof base.liveComment),
            onAdd,
          }}
        />,
      );
      expect(notificationInput()).toBeNull();
      fireEvent.click(screen.getByText(t("liveComment.add")));
      expect(onAdd).toHaveBeenCalledTimes(1);
      unmount();
    }
  });

  it("error は節ごとに見出しと取得失敗の表示を出し、再試行はその節の onRetry だけを呼ぶ", () => {
    const onRetryNotification = vi.fn();
    const onRetryLiveComment = vi.fn();
    const { props } = setup({
      notification: { status: "error", onRetry: onRetryNotification },
      liveComment: { status: "error", onRetry: onRetryLiveComment },
    });
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(2);
    expect(alerts[0].textContent).toContain(t("settings.notificationLoadFailed"));
    expect(alerts[1].textContent).toContain(t("settings.liveCommentLoadFailed"));
    expect(alerts[0].textContent).toContain(t("settings.notificationLoadFailedDescription"));
    expect(alerts[1].textContent).toContain(t("settings.liveCommentLoadFailedDescription"));
    expect(screen.getByRole("heading", { name: t("notification.title") })).toBeTruthy();
    expect(screen.getByRole("heading", { name: t("liveComment.title") })).toBeTruthy();
    expect(notificationInput()).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: t("settings.display.themeOptions.dark") }));
    expect(props.display.onColorSchemeChange).toHaveBeenCalledWith("dark");

    const retries = screen.getAllByRole("button", { name: t("common.retry") });
    fireEvent.click(retries[1]);
    expect(onRetryLiveComment).toHaveBeenCalledTimes(1);
    expect(onRetryNotification).not.toHaveBeenCalled();
    fireEvent.click(retries[0]);
    expect(onRetryNotification).toHaveBeenCalledTimes(1);
    expect(onRetryLiveComment).toHaveBeenCalledTimes(1);
  });

  it.each(["loading", "error"] as const)(
    "%s から ready に変わっても、テーマの切り替えは同じ DOM 要素のまま",
    (from) => {
      const ready = makeProps();
      const { rerender } = setup({
        notification: { status: from, onRetry: vi.fn() },
        liveComment: { status: from, onRetry: vi.fn() },
      });
      const name = t("settings.display.themeOptions.dark");
      const before = screen.getByRole("button", { name });
      rerender(<Settings {...ready} />);
      expect(screen.getByRole("button", { name })).toBe(before);
    },
  );

  it("children (ダイアログ用スロット) を描画する", () => {
    setup({ children: <div data-testid="modal-slot">modal</div> });
    expect(screen.getByTestId("modal-slot")).toBeTruthy();
  });

  it("節の結果のトーストをページで 1 つ出す", async () => {
    setup();
    // 通知のイベントも switch なので、実況コメントの節の中から引く。有効 → 停止。
    const list = screen.getByRole("heading", { name: t("liveComment.title") }).closest("section")!;
    fireEvent.click(within(list).getAllByRole("switch")[0]);
    await waitFor(() => expect(screen.getAllByText(t("common.toast.disabled"))).toHaveLength(1));
  });

  it("children (子ルート) が useShowToast で出したトーストを、ページのトーストに出す", () => {
    function Child() {
      const show = useShowToast();
      return <button onClick={() => show("追加しました", "success")}>child</button>;
    }
    setup({ children: <Child /> });
    fireEvent.click(screen.getByText("child"));
    expect(screen.getAllByText("追加しました")).toHaveLength(1);
  });
});
