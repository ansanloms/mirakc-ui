import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ProgramMeta from "./ProgramMeta.tsx";
import { sampleServices } from "../../lib/fixtures.ts";

describe("ProgramMeta", () => {
  it("局名と時刻を出す", () => {
    render(<ProgramMeta service={sampleServices[0]}>12:00 – 12:30</ProgramMeta>);
    expect(screen.getByText(sampleServices[0].name)).toBeTruthy();
    expect(screen.getByText("12:00 – 12:30")).toBeTruthy();
  });

  it("局が無ければ局名を出さず、時刻だけ出す", () => {
    const { container } = render(<ProgramMeta>12:00 – 12:30</ProgramMeta>);
    expect(screen.getByText("12:00 – 12:30")).toBeTruthy();
    expect(container.textContent).toBe("12:00 – 12:30");
  });
});
