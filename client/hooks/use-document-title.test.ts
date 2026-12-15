import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useDocumentTitle } from "./use-document-title.ts";

describe("useDocumentTitle", () => {
  it("mount 時に document.title を設定する", () => {
    renderHook(() => useDocumentTitle("題"));
    expect(document.title).toBe("題");
  });

  it("title が変わったら設定し直す", () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: "最初" },
    });
    rerender({ title: "次" });
    expect(document.title).toBe("次");
  });
});
