import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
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

  it("className を受け取る", () => {
    const { container } = render(<State title="t" className="extra" />);
    expect((container.firstChild as HTMLElement).classList.contains("extra")).toBe(true);
  });
});
