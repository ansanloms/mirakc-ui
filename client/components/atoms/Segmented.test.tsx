import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Segmented from "./Segmented.tsx";

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

describe("Segmented", () => {
  it("名前つきの group に選択肢を button で並べる", () => {
    render(<Segmented label="種類" options={options} value="a" onChange={() => {}} />);
    const group = screen.getByRole("group", { name: "種類" });
    expect(group.querySelectorAll("button").length).toBe(2);
    expect(screen.getByRole("button", { name: "A" }).getAttribute("type")).toBe("button");
  });

  it("選択中だけ aria-pressed が true になる", () => {
    render(<Segmented label="種類" options={options} value="b" onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "A" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: "B" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("押すと値つきで onChange が発火する", () => {
    const onChange = vi.fn();
    render(<Segmented label="種類" options={options} value="a" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "B" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("className を足せる", () => {
    render(
      <Segmented label="種類" options={options} value="a" onChange={() => {}} className="x" />,
    );
    expect(screen.getByRole("group").classList.contains("x")).toBe(true);
  });

  it("block を渡すと block 用のクラスが付く", () => {
    const { rerender } = render(
      <Segmented label="種類" options={options} value="a" onChange={() => {}} />,
    );
    const plain = screen.getByRole("group").className;
    rerender(<Segmented label="種類" options={options} value="a" onChange={() => {}} block />);
    expect(screen.getByRole("group").className).not.toBe(plain);
  });
});
