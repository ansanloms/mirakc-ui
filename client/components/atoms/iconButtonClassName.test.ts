import { describe, expect, it } from "vitest";
import styles from "./IconButton.module.css";
import { iconButtonClassName } from "./iconButtonClassName.ts";

const classes = (options?: Parameters<typeof iconButtonClassName>[0]) =>
  iconButtonClassName(options).split(" ");

describe("iconButtonClassName", () => {
  it("styles.button を常に含み、既定では line・danger・undefined を含まない", () => {
    const names = classes();
    expect(names).toContain(styles.button);
    expect(names).not.toContain(styles.line);
    expect(names).not.toContain(styles.danger);
    expect(names).not.toContain("undefined");
  });

  it("variant: line で styles.line を含む", () => {
    const names = classes({ variant: "line" });
    expect(names).toContain(styles.button);
    expect(names).toContain(styles.line);
  });

  it("danger で styles.danger を含む", () => {
    expect(classes({ danger: true })).toContain(styles.danger);
  });

  it("className を含む", () => {
    expect(classes({ className: "extra" })).toContain("extra");
  });
});
