import { describe, expect, it } from "vitest";
import {
  addLiveCommentMapping,
  fetchLiveCommentMappings,
  removeLiveCommentMapping,
  updateLiveCommentMapping,
} from "./live-comment-settings.ts";

const mapping = {
  id: "m1",
  channel: "GR_1",
  source: "nicolive",
  channelId: "ch1",
  enabled: true,
};
const input = { channel: "GR_1", source: "nicolive" as const, channelId: "ch1", enabled: true };

describe("live-comment-settings api client", () => {
  it("fetchLiveCommentMappings: GET の JSON を返す", async () => {
    const fetchFn = ((requestUrl: RequestInfo | URL) => {
      expect(String(requestUrl)).toBe("/api/live-comment-settings");
      return Promise.resolve(Response.json([mapping]));
    }) as typeof fetch;

    expect(await fetchLiveCommentMappings(fetchFn)).toEqual([mapping]);
  });

  it("addLiveCommentMapping: POST して結果を返す", async () => {
    const fetchFn = ((_: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      expect(JSON.parse(String(init?.body))).toEqual(input);
      return Promise.resolve(Response.json(mapping));
    }) as typeof fetch;

    expect(await addLiveCommentMapping(input, fetchFn)).toEqual(mapping);
  });

  it("updateLiveCommentMapping: PUT して結果を返す", async () => {
    const fetchFn = ((requestUrl: RequestInfo | URL, init?: RequestInit) => {
      expect(String(requestUrl)).toBe("/api/live-comment-settings/m1");
      expect(init?.method).toBe("PUT");
      return Promise.resolve(Response.json(mapping));
    }) as typeof fetch;

    expect(await updateLiveCommentMapping("m1", input, fetchFn)).toEqual(mapping);
  });

  it("removeLiveCommentMapping: DELETE する", async () => {
    const fetchFn = ((requestUrl: RequestInfo | URL, init?: RequestInit) => {
      expect(String(requestUrl)).toBe("/api/live-comment-settings/m1");
      expect(init?.method).toBe("DELETE");
      return Promise.resolve(Response.json({ ok: true }));
    }) as typeof fetch;

    await removeLiveCommentMapping("m1", fetchFn);
  });

  it("エラー応答は throw する", async () => {
    const fetchFn = (() => Promise.resolve(new Response("ng", { status: 502 }))) as typeof fetch;

    await expect(fetchLiveCommentMappings(fetchFn)).rejects.toThrow(
      "live-comment-settings api failed: 502",
    );
    await expect(addLiveCommentMapping(input, fetchFn)).rejects.toThrow();
    await expect(updateLiveCommentMapping("m1", input, fetchFn)).rejects.toThrow();
    await expect(removeLiveCommentMapping("m1", fetchFn)).rejects.toThrow();
  });
});
