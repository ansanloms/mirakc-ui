import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import TabPanel from "./TabPanel.tsx";
import { t } from "../../../locales/i18n.ts";

describe("TabPanel", () => {
  it("3 つのタブと children を描画する", () => {
    render(
      <TabPanel tab="select" onChangeTab={() => {}} liveCount={3}>
        <p>本文コンテンツ</p>
      </TabPanel>,
    );
    expect(screen.getByRole("button", { name: t("watch.tab.select") })).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(3);
    // live タブはラベル + 件数を含む。
    expect(
      screen.getByRole("button", {
        name: new RegExp(t("watch.tab.live")),
      }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: t("watch.tab.info") })).toBeTruthy();
    expect(screen.getByText("本文コンテンツ")).toBeTruthy();
  });

  it("live タブの件数は省略すると出さず、0 件なら 0 を出す", () => {
    const { rerender } = render(
      <TabPanel tab="select" onChangeTab={() => {}}>
        <p />
      </TabPanel>,
    );
    expect(screen.getByRole("button", { name: t("watch.tab.live") })).toBeTruthy();

    rerender(
      <TabPanel tab="select" onChangeTab={() => {}} liveCount={0}>
        <p />
      </TabPanel>,
    );
    expect(screen.getByText("0")).toBeTruthy();
  });

  it("live タブに件数が出る", () => {
    render(
      <TabPanel tab="select" onChangeTab={() => {}} liveCount={5}>
        <p />
      </TabPanel>,
    );
    expect(screen.getByText("5")).toBeTruthy();
  });

  it("タブクリックで onChangeTab がその id で発火する", () => {
    const onChangeTab = vi.fn();
    render(
      <TabPanel tab="select" onChangeTab={onChangeTab}>
        <p />
      </TabPanel>,
    );
    fireEvent.click(screen.getByRole("button", { name: t("watch.tab.live") }));
    expect(onChangeTab).toHaveBeenCalledTimes(1);
    expect(onChangeTab).toHaveBeenCalledWith("live");
  });

  it("tab prop で選択中のタブだけが aria-current=true を持ち、描き直すと移る", () => {
    const { rerender } = render(
      <TabPanel tab="select" onChangeTab={() => {}}>
        <p />
      </TabPanel>,
    );
    const select = screen.getByRole("button", { name: t("watch.tab.select") });
    const live = screen.getByRole("button", { name: t("watch.tab.live") });
    const info = screen.getByRole("button", { name: t("watch.tab.info") });
    expect(select.getAttribute("aria-current")).toBe("true");
    expect(live.hasAttribute("aria-current")).toBe(false);
    expect(info.hasAttribute("aria-current")).toBe(false);

    rerender(
      <TabPanel tab="live" onChangeTab={() => {}}>
        <p />
      </TabPanel>,
    );
    expect(select.hasAttribute("aria-current")).toBe(false);
    expect(live.getAttribute("aria-current")).toBe("true");
    expect(info.hasAttribute("aria-current")).toBe(false);
  });
});
