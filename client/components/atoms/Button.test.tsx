import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Button from "./Button.tsx";
import { buttonClassName } from "./buttonClassName.ts";

describe("Button", () => {
  it("children をラベルとして button に描画する", () => {
    render(<Button>決定</Button>);
    const button = screen.getByRole("button", { name: "決定" });
    expect(button.tagName).toBe("BUTTON");
  });

  it("type の既定は button で、指定すれば上書きできる", () => {
    const { rerender } = render(<Button>送信</Button>);
    expect(screen.getByRole("button", { name: "送信" }).getAttribute("type")).toBe("button");
    rerender(<Button type="submit">送信</Button>);
    expect(screen.getByRole("button", { name: "送信" }).getAttribute("type")).toBe("submit");
  });

  it("onClick を透過する", () => {
    let clicked = 0;
    render(<Button onClick={() => clicked++}>送信</Button>);
    screen.getByRole("button", { name: "送信" }).click();
    expect(clicked).toBe(1);
  });

  it("variant の既定は default で、指定した種類が data-variant に出る", () => {
    const { rerender } = render(<Button>a</Button>);
    expect(screen.getByRole("button").getAttribute("data-variant")).toBe("default");
    for (const variant of ["primary", "danger", "quiet", "quietDanger"] as const) {
      rerender(<Button variant={variant}>a</Button>);
      expect(screen.getByRole("button").getAttribute("data-variant")).toBe(variant);
    }
  });

  it("size の既定は md で、sm を指定できる", () => {
    const { rerender } = render(<Button>a</Button>);
    expect(screen.getByRole("button").getAttribute("data-size")).toBe("md");
    rerender(<Button size="sm">a</Button>);
    expect(screen.getByRole("button").getAttribute("data-size")).toBe("sm");
  });

  it("icon を文字の前に 16px で描画する", () => {
    render(<Button icon="plus">追加</Button>);
    const button = screen.getByRole("button", { name: "追加" });
    const icon = button.querySelector('[data-icon="plus"]');
    expect(icon).not.toBeNull();
    expect(icon?.getAttribute("width")).toBe("16");
    expect(button.firstElementChild).toBe(icon);
  });

  it("icon が無ければアイコンを描画しない", () => {
    render(<Button>追加</Button>);
    expect(screen.getByRole("button").querySelector("[data-icon]")).toBeNull();
  });

  it("disabled では押せない", () => {
    let clicked = 0;
    render(
      <Button disabled onClick={() => clicked++}>
        送信
      </Button>,
    );
    const button = screen.getByRole("button", { name: "送信" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    button.click();
    expect(clicked).toBe(0);
  });

  it("className を足せる", () => {
    render(<Button className="extra">a</Button>);
    expect(screen.getByRole("button").classList.contains("extra")).toBe(true);
  });

  it("buttonClassName は Button と同じクラスを返し、リンクにも当てられる", () => {
    render(
      <>
        <Button variant="primary" size="sm" className="extra">
          a
        </Button>
        <a
          href="/x"
          className={buttonClassName({ variant: "primary", size: "sm", className: "extra" })}
        >
          b
        </a>
      </>,
    );
    expect(screen.getByRole("link").className).toBe(screen.getByRole("button").className);
  });
});
