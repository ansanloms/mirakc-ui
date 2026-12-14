import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import AppHeader from "./AppHeader.tsx";
import { renderWithRouter } from "../../lib/test-router.tsx";
import { t } from "../../locales/i18n.ts";

async function setup(current: Parameters<typeof AppHeader>[0]["current"], title = "画面名") {
  renderWithRouter(<AppHeader current={current} title={title} />);
  return await screen.findByRole("navigation", { name: t("nav.label") });
}

describe("AppHeader", () => {
  it("画面の名前を h1 に出す", async () => {
    await setup("program", "番組表");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("番組表");
  });

  it("h1 は current に依らず常に DOM にある", async () => {
    for (const current of ["program", "watch", "recordings", "settings", null] as const) {
      const { unmount } = renderWithRouter(<AppHeader current={current} title="画面名" />);
      expect(await screen.findAllByRole("heading", { level: 1 })).toHaveLength(1);
      unmount();
    }
  });

  it("nav に番組表と視聴の入口を並べ、設定の入口は nav の外に置く", async () => {
    const nav = await setup("program");
    expect(within(nav).getByRole("link", { name: t("nav.program") })).toBeTruthy();
    expect(
      within(nav)
        .getByRole("link", { name: t("nav.watch") })
        .getAttribute("href"),
    ).toBe("/watch");
    const settings = screen.getByRole("link", { name: t("nav.settings") });
    expect(settings.getAttribute("href")).toBe("/settings");
    expect(nav.contains(settings)).toBe(false);
  });

  it("nav に録画の入口を並べる", async () => {
    const nav = await setup("recordings");
    const link = within(nav).getByRole("link", { name: t("nav.recordings") });
    expect(link.getAttribute("href")).toBe("/recordings");
    expect(link.getAttribute("aria-current")).toBe("page");
  });

  it("番組表は既定の放送波の番組表へ向かう", async () => {
    const nav = await setup("watch");
    expect(
      within(nav)
        .getByRole("link", { name: t("nav.program") })
        .getAttribute("href"),
    ).toMatch(/^\/program\/[A-Z]+$/);
  });

  it("current の入口にだけ aria-current=page を付ける", async () => {
    const nav = await setup("watch");
    expect(
      within(nav)
        .getByRole("link", { name: t("nav.watch") })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(nav)
        .getByRole("link", { name: t("nav.program") })
        .getAttribute("aria-current"),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: t("nav.settings") }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("current が settings なら設定の入口が選択中になる", async () => {
    const nav = await setup("settings");
    expect(screen.getByRole("link", { name: t("nav.settings") }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(
      within(nav)
        .queryAllByRole("link")
        .filter((a) => a.hasAttribute("aria-current")),
    ).toEqual([]);
  });

  it("current が null ならどの入口も選択中にしない", async () => {
    await setup(null);
    expect(screen.getAllByRole("link").filter((a) => a.hasAttribute("aria-current"))).toEqual([]);
  });

  describe("search", () => {
    const linkName = t("search.label");

    function renderSearch(query: string | undefined, path = "/") {
      const onQueryChange = vi.fn();
      renderWithRouter(
        <AppHeader current="program" title="番組表" search={{ query, onQueryChange }} />,
        path,
      );
      return onQueryChange;
    }

    it("search を渡さなければ検索の入口を出さない", async () => {
      await setup("program");
      expect(screen.queryByRole("link", { name: linkName })).toBeNull();
      expect(screen.queryByRole("searchbox")).toBeNull();
      expect(screen.queryByRole("link", { name: t("search.back") })).toBeNull();
    });

    it("query が undefined なら検索のページへのリンクを、設定の前に出す", async () => {
      renderSearch(undefined);
      const link = await screen.findByRole("link", { name: linkName });
      expect(link.getAttribute("href")).toBe("/search");
      expect(link.hasAttribute("aria-keyshortcuts")).toBe(false);
      expect(link.getAttribute("aria-current")).toBeNull();
      expect(screen.queryByRole("searchbox")).toBeNull();
      expect(screen.queryByRole("link", { name: t("search.back") })).toBeNull();
      const settings = screen.getByRole("link", { name: t("nav.settings") });
      expect(
        link.compareDocumentPosition(settings) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("query が文字列なら、検索欄と番組表へ戻るリンクを出し、検索のリンクは出さない", async () => {
      renderSearch("ニュース", "/search");
      const input = (await screen.findByRole("searchbox", { name: linkName })) as HTMLInputElement;
      expect(input.value).toBe("ニュース");
      expect(document.activeElement).toBe(input);
      expect(screen.queryByRole("link", { name: linkName })).toBeNull();
      expect(screen.getByRole("link", { name: t("search.back") }).getAttribute("href")).toBe("/");
    });

    it("戻るリンクにも検索のリンクにも、意図しない aria-current が付かない", async () => {
      // 戻る先の "/" は、既定の前方一致だとどのパスでも選択中になる。
      const { unmount } = renderWithRouter(
        <AppHeader
          current="program"
          title="番組表"
          search={{ query: "", onQueryChange: vi.fn() }}
        />,
        "/search",
      );
      expect(
        (await screen.findByRole("link", { name: t("search.back") })).getAttribute("aria-current"),
      ).toBeNull();
      unmount();

      renderSearch(undefined, "/recordings");
      expect(
        (await screen.findByRole("link", { name: linkName })).getAttribute("aria-current"),
      ).toBeNull();
    });

    it("検索欄の入力は onQueryChange に渡る", async () => {
      const onQueryChange = renderSearch("", "/search");
      const input = await screen.findByRole("searchbox");
      vi.useFakeTimers();
      try {
        fireEvent.change(input, { target: { value: "ニュース" } });
        await act(async () => {
          await vi.advanceTimersByTimeAsync(300);
        });
        expect(onQueryChange).toHaveBeenCalledWith("ニュース");
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
