import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Chip from "./Chip.tsx";

describe("Chip", () => {
  it("type=button の button として描画する", () => {
    render(<Chip selected={false}>ドラマ</Chip>);
    expect(screen.getByRole("button", { name: "ドラマ" }).getAttribute("type")).toBe("button");
  });

  it("selected が aria-pressed に出る", () => {
    const { rerender } = render(<Chip selected={false}>a</Chip>);
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("false");
    rerender(<Chip selected>a</Chip>);
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("true");
  });

  it("onClick を透過する", () => {
    let clicked = 0;
    render(
      <Chip selected={false} onClick={() => clicked++}>
        a
      </Chip>,
    );
    screen.getByRole("button").click();
    expect(clicked).toBe(1);
  });

  it("dotColor があれば先頭に点を出し、色を style に当てる", () => {
    const { container } = render(
      <Chip selected={false} dotColor="var(--c)">
        a
      </Chip>,
    );
    const dot = container.querySelector("button > span") as HTMLElement;
    expect(dot.style.backgroundColor).toBe("var(--c)");
    expect(dot.nextElementSibling?.textContent).toBe("a");
  });

  it("dotColor が無ければ点を出さない", () => {
    const { container } = render(<Chip selected={false}>a</Chip>);
    expect(container.querySelectorAll("button > span").length).toBe(1);
  });

  it("children が要素なら span で包まず、点を子より先に出す", () => {
    const { container } = render(
      <Chip selected={false} dotColor="var(--c)">
        <em>x</em>
      </Chip>,
    );
    const button = container.querySelector("button") as HTMLElement;
    expect(button.querySelector("em")?.parentElement).toBe(button);
    expect(button.children.length).toBe(2);
    expect((button.children[0] as HTMLElement).style.backgroundColor).toBe("var(--c)");
    expect(button.children[1].tagName).toBe("EM");
  });

  it("disabled では押せない", () => {
    let clicked = 0;
    render(
      <Chip selected={false} disabled onClick={() => clicked++}>
        a
      </Chip>,
    );
    screen.getByRole("button").click();
    expect(clicked).toBe(0);
  });
});
