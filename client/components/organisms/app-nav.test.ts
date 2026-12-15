import { describe, expect, it } from "vitest";
import { resolveCurrent } from "./app-nav.ts";

describe("resolveCurrent", () => {
  it.each([
    ["/program/GR", "program"],
    ["/program/GR/123", "program"],
    ["/search", "program"],
    ["/watch", "watch"],
    ["/watch/123", "watch"],
    ["/settings", "settings"],
    ["/recordings", "recordings"],
    ["/recordings/keywords", "recordings"],
    ["/recordings/keywords/new", "recordings"],
    ["/", null],
    ["/unknown", null],
    ["/programs", null],
    ["/searches", null],
  ])("%s は %s", (pathname, expected) => {
    expect(resolveCurrent(pathname)).toBe(expected);
  });
});
