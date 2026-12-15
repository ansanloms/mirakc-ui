import { describe, expect, it } from "vitest";
import { fetchRecordingHistory } from "./recording-history.ts";
import { buildRecordingSchedules } from "../fixtures.ts";

const history = buildRecordingSchedules().filter((s) => s.state === "failed");

describe("fetchRecordingHistory", () => {
  it("200 は応答の予約の配列を返す", async () => {
    const fetchFn = ((requestUrl: RequestInfo | URL) => {
      expect(String(requestUrl)).toBe("/api/mirakc/recording/history");
      return Promise.resolve(Response.json(history));
    }) as typeof fetch;
    expect(await fetchRecordingHistory(fetchFn)).toEqual(history);
  });

  it("404 (endpoint を持たない古い mirakc) は空を返す", async () => {
    const fetchFn = (() =>
      Promise.resolve(new Response("not found", { status: 404 }))) as typeof fetch;
    expect(await fetchRecordingHistory(fetchFn)).toEqual([]);
  });

  it("200 でも配列でなければ例外にする", async () => {
    const fetchFn = (() => Promise.resolve(Response.json({}))) as typeof fetch;
    await expect(fetchRecordingHistory(fetchFn)).rejects.toThrow("non-array");
  });

  it("404 以外の失敗は例外にする", async () => {
    const fetchFn = (() => Promise.resolve(new Response("ng", { status: 500 }))) as typeof fetch;
    await expect(fetchRecordingHistory(fetchFn)).rejects.toThrow("500");
  });
});
