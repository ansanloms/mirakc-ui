import type { ComponentProps } from "react";
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import TabNav from "./TabNav.tsx";
import { renderWithRouter } from "../../lib/test-router.tsx";

const items: ComponentProps<typeof TabNav>["items"] = [
  { id: "a", label: "予約", linkProps: { to: "/recordings" } },
  { id: "b", label: "キーワード録画", linkProps: { to: "/recordings/keywords" } },
];

describe("TabNav", () => {
  it("nav に名前を付け、項目をリンクで並べる", async () => {
    renderWithRouter(<TabNav label="録画" items={items} current="a" />);
    const nav = await screen.findByRole("navigation", { name: "録画" });
    expect(nav.querySelectorAll("a")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "キーワード録画" }).getAttribute("href")).toBe(
      "/recordings/keywords",
    );
  });

  it("current の項目にだけ aria-current=page を付ける", async () => {
    renderWithRouter(<TabNav label="録画" items={items} current="b" />);
    expect(
      (await screen.findByRole("link", { name: "キーワード録画" })).getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.getByRole("link", { name: "予約" }).getAttribute("aria-current")).toBeNull();
  });

  it("子のパスでは、同じ接頭辞の親の項目を選択中にしない", async () => {
    renderWithRouter(<TabNav label="録画" items={items} current="b" />, "/recordings/keywords");
    expect(
      (await screen.findByRole("link", { name: "キーワード録画" })).getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.getByRole("link", { name: "予約" }).getAttribute("aria-current")).toBeNull();
  });

  it("search が付いても、その項目は選択中のまま", async () => {
    renderWithRouter(<TabNav label="録画" items={items} current="a" />, "/recordings?program=123");
    expect((await screen.findByRole("link", { name: "予約" })).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(
      screen.getByRole("link", { name: "キーワード録画" }).getAttribute("aria-current"),
    ).toBeNull();
  });
});
