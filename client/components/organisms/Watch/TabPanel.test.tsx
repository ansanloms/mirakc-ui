import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import TabPanel from "./TabPanel.tsx";
import { t } from "../../../locales/i18n.ts";

describe("TabPanel", () => {
  it("2 つのタブと children を描画する", () => {
    render(
      <TabPanel tab="select" onChangeTab={() => {}} liveCount={3}>
        <p>本文コンテンツ</p>
      </TabPanel>,
    );
    expect(screen.getByRole("button", { name: t("watch.tab.select") })).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(2);
    // live タブはラベル + 件数を含む。
    expect(
      screen.getByRole("button", {
        name: new RegExp(t("watch.tab.live")),
      }),
    ).toBeTruthy();
    expect(screen.getByText("本文コンテンツ")).toBeTruthy();
  });

  it("live タブの件数は 0 件のとき出さない", () => {
    render(
      <TabPanel tab="select" onChangeTab={() => {}} liveCount={0}>
        <p />
      </TabPanel>,
    );
    expect(screen.getByRole("button", { name: t("watch.tab.live") })).toBeTruthy();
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
      <TabPanel tab="select" onChangeTab={onChangeTab} liveCount={0}>
        <p />
      </TabPanel>,
    );
    fireEvent.click(screen.getByRole("button", { name: t("watch.tab.live") }));
    expect(onChangeTab).toHaveBeenCalledTimes(1);
    expect(onChangeTab).toHaveBeenCalledWith("live");
  });

  it("tab prop でアクティブタブの aria/クラスが切り替わる (live アクティブ)", () => {
    const { rerender } = render(
      <TabPanel tab="select" onChangeTab={() => {}} liveCount={0}>
        <p />
      </TabPanel>,
    );
    const liveBtn = screen.getByRole("button", { name: t("watch.tab.live") });
    const selectBtn = screen.getByRole("button", {
      name: t("watch.tab.select"),
    });
    const activeBefore = liveBtn.className;
    rerender(
      <TabPanel tab="live" onChangeTab={() => {}} liveCount={0}>
        <p />
      </TabPanel>,
    );
    // live タブのクラスが select アクティブ時と変わる (active クラス付与)。
    expect(liveBtn.className).not.toBe(activeBefore);
    expect(liveBtn.className).not.toBe(selectBtn.className);
  });
});
