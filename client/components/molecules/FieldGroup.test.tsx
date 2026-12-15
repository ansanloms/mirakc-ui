import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FieldGroup from "./FieldGroup.tsx";

describe("FieldGroup", () => {
  it("見出しを group の名前にする", () => {
    render(
      <FieldGroup label="ジャンル">
        <button type="button">中身</button>
      </FieldGroup>,
    );
    expect(screen.getByRole("group", { name: "ジャンル" })).toBeTruthy();
  });

  it("bar が無ければ見出しを group の直下に置き、action は渡せない", () => {
    render(
      // @ts-expect-error bar 無しで action は渡せない
      <FieldGroup label="ジャンル" action={<button type="button">解除</button>}>
        x
      </FieldGroup>,
    );
    const label = screen.getByText("ジャンル");
    expect(label.parentElement).toBe(screen.getByRole("group"));
  });

  it("bar なら見出しと操作を同じ帯に置く", () => {
    render(
      <FieldGroup label="ジャンル" bar action={<button type="button">解除</button>}>
        x
      </FieldGroup>,
    );
    const label = screen.getByText("ジャンル");
    expect(label.parentElement).not.toBe(screen.getByRole("group"));
    expect(label.parentElement).toBe(screen.getByRole("button", { name: "解除" }).parentElement);
  });

  it("hint は中身の後ろに出し、無ければ出さない", () => {
    const { rerender, container } = render(
      <FieldGroup label="A" hint="補足の文">
        中身
      </FieldGroup>,
    );
    expect(screen.getByText("補足の文")).toBe(container.querySelector("p"));
    expect(screen.getByRole("group").lastElementChild?.textContent).toBe("補足の文");
    rerender(<FieldGroup label="A">中身</FieldGroup>);
    expect(container.querySelector("p")).toBeNull();
  });

  it("FieldGroup ごとに別の id を作る", () => {
    render(
      <>
        <FieldGroup label="A">x</FieldGroup>
        <FieldGroup label="B">y</FieldGroup>
      </>,
    );
    expect(screen.getByText("A").id).not.toBe(screen.getByText("B").id);
  });
});
