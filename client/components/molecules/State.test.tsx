import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import State from "./State.tsx";

describe("State", () => {
  it("題を h3、説明と action を描画する。empty にアイコンと role は付かない", () => {
    const { container } = render(
      <State title="空です" description="追加してください" action={<button>追加</button>} />,
    );
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("空です");
    expect(screen.getByText("追加してください")).toBeTruthy();
    expect(screen.getByRole("button", { name: "追加" })).toBeTruthy();
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("description を省くと説明の段落を出さない", () => {
    const { container } = render(<State title="空です" />);
    expect(container.querySelector("p")).toBeNull();
  });

  it("error は role=alert で警告のアイコンを出す", () => {
    const { container } = render(<State variant="error" title="取得できません" />);
    expect(screen.getByRole("alert").textContent).toContain("取得できません");
    expect(container.querySelector("[data-icon='triangle-alert']")).not.toBeNull();
  });

  it("card=false は card と別のクラスになる", () => {
    const card = render(<State title="t" />);
    const cardClass = (card.container.firstChild as HTMLElement).className;
    card.unmount();

    const bare = render(<State title="t" card={false} />);
    const bareClass = (bare.container.firstChild as HTMLElement).className;

    expect(bareClass).not.toBe(cardClass);
  });

  it("onRetry を渡すと再試行のボタンを出し、押すと呼ぶ", () => {
    const onRetry = vi.fn();
    render(<State variant="error" title="取得できません" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "再試行" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("onRetry が無ければボタンを出さない。action があれば onRetry より優先する", () => {
    const first = render(<State variant="error" title="t" />);
    expect(screen.queryByRole("button")).toBeNull();
    first.unmount();

    render(<State variant="error" title="t" action={<button>別</button>} onRetry={() => {}} />);
    expect(screen.getByRole("button", { name: "別" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "再試行" })).toBeNull();
  });
});
