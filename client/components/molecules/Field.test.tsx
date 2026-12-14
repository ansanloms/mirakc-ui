import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Input from "../atoms/Input.tsx";
import Field from "./Field.tsx";

describe("Field", () => {
  it("label と入力を結ぶ", () => {
    render(<Field label="名前">{(control) => <Input {...control} />}</Field>);
    const input = screen.getByLabelText("名前");
    expect(input.tagName).toBe("INPUT");
  });

  it("補足があれば aria-describedby で結ぶ", () => {
    render(
      <Field label="名前" hint="補足の文">
        {(control) => <Input {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText("名前");
    const hint = screen.getByText("補足の文");
    expect(input.getAttribute("aria-describedby")).toBe(hint.id);
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("補足もエラーも無ければ aria-describedby を渡さない", () => {
    render(<Field label="名前">{(control) => <Input {...control} />}</Field>);
    expect(screen.getByLabelText("名前").hasAttribute("aria-describedby")).toBe(false);
  });

  it("エラーは補足の代わりに出し、aria-describedby と invalid をエラー側にする", () => {
    render(
      <Field label="名前" hint="補足の文" error="エラーの文">
        {(control) => <Input {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText("名前");
    const error = screen.getByText("エラーの文");
    expect(screen.queryByText("補足の文")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBe(error.id);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(error.getAttribute("role")).toBeNull();
  });

  it("Field ごとに別の id を作る", () => {
    render(
      <>
        <Field label="A">{(control) => <Input {...control} />}</Field>
        <Field label="B">{(control) => <Input {...control} />}</Field>
      </>,
    );
    expect(screen.getByLabelText("A").id).not.toBe(screen.getByLabelText("B").id);
  });
});
