import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import Skeleton from "./Skeleton.tsx";
import styles from "./Skeleton.module.css";

describe("Skeleton", () => {
  it("aria-hidden で、width と height を style に反映する", () => {
    const { container } = render(<Skeleton width="55%" height="2rem" />);
    const el = container.firstChild as HTMLElement;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.style.width).toBe("55%");
    expect(el.style.height).toBe("2rem");
  });

  it("className を受け取る", () => {
    const { container } = render(<Skeleton className="extra" />);
    expect((container.firstChild as HTMLElement).classList.contains("extra")).toBe(true);
  });

  it("radius=card で card クラスを付け、省略時は付けない", () => {
    const { container, rerender } = render(<Skeleton />);
    const has = () => (container.firstChild as HTMLElement).classList.contains(styles.card);
    expect(styles.card).toBeTruthy();
    expect(has()).toBe(false);
    rerender(<Skeleton radius="card" />);
    expect(has()).toBe(true);
  });
});
