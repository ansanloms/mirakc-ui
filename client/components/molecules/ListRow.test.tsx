import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ListRow from "./ListRow.tsx";

describe("ListRow", () => {
  it("題だけでも li で描画する", () => {
    render(<ListRow title="サッカー" />);
    expect(screen.getByRole("listitem").textContent).toBe("サッカー");
  });

  it("leading・caption・trailing を出す", () => {
    render(
      <ListRow
        leading={<button type="button">lead</button>}
        title="サッカー"
        caption="すべてのチャンネル"
        trailing={<button type="button">trail</button>}
      />,
    );
    expect(screen.getByText("lead")).toBeTruthy();
    expect(screen.getByText("すべてのチャンネル")).toBeTruthy();
    expect(screen.getByText("trail")).toBeTruthy();
  });

  it("caption・trailing を省くと領域を作らない", () => {
    const { container } = render(<ListRow title="a" />);
    expect(container.querySelectorAll("li > div").length).toBe(1);
  });

  it("null・undefined・false の領域は作らない", () => {
    const { container } = render(
      <ListRow leading={false} title="a" caption={null} trailing={undefined} />,
    );
    expect(container.querySelectorAll("li > div").length).toBe(1);
  });

  it("true・空文字の領域は作らない", () => {
    const { container } = render(<ListRow leading={true} title="a" caption="" trailing={true} />);
    expect(container.querySelectorAll("li > div").length).toBe(1);
  });

  it("0 は領域を作って出す", () => {
    render(<ListRow title="a" caption={0} />);
    expect(screen.getByText("0")).toBeTruthy();
  });

  it("className を足せる", () => {
    render(<ListRow title="a" className="extra" />);
    expect(screen.getByRole("listitem").classList.contains("extra")).toBe(true);
  });

  it("onSelect を渡すと leading・title・caption を 1 つのボタンで包み、trailing は外に置く", () => {
    const onSelect = vi.fn();
    render(
      <ListRow
        leading={<i data-testid="lead" />}
        title="サッカー"
        caption="NHK総合"
        trailing={<button type="button">trail</button>}
        onSelect={onSelect}
      />,
    );
    const select = screen.getByRole("button", { name: "サッカー NHK総合" });
    expect(select.querySelector("[data-testid=lead]")).not.toBeNull();
    expect(select.closest("li")?.firstElementChild).toBe(select);
    expect(select.contains(screen.getByText("trail"))).toBe(false);

    fireEvent.click(select);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("onSelect を渡さなければボタンを作らない", () => {
    render(<ListRow title="a" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
