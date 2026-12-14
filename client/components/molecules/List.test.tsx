import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import List from "./List.tsx";
import ListRow from "./ListRow.tsx";

describe("List", () => {
  it("ul に行を並べ、label を aria-label にする", () => {
    render(
      <List label="一覧">
        <ListRow title="a" />
        <ListRow title="b" />
      </List>,
    );
    const list = screen.getByRole("list", { name: "一覧" });
    expect(list.tagName).toBe("UL");
    expect(screen.getAllByRole("listitem").length).toBe(2);
  });

  it("label を省くと aria-label を付けない", () => {
    render(
      <List>
        <ListRow title="a" />
      </List>,
    );
    expect(screen.getByRole("list").hasAttribute("aria-label")).toBe(false);
  });

  it("className を足せる", () => {
    render(
      <List className="extra">
        <ListRow title="a" />
      </List>,
    );
    expect(screen.getByRole("list").classList.contains("extra")).toBe(true);
  });
});
