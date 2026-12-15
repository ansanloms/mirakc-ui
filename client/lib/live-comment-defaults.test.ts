import { afterEach, describe, expect, it, vi } from "vitest";
import { applyDefaultMappings, planDefaultApply } from "./live-comment-defaults.ts";
import { isValidChannelId } from "../../server/lib/live-comment-settings.ts";
import type { LiveCommentMappingInput } from "./api/live-comment-settings.ts";
import {
  LIVE_COMMENT_DEFAULT_REGIONS,
  type LiveCommentDefaultMapping,
} from "../assets/datas/live-comment-defaults.ts";

const defaults: LiveCommentDefaultMapping[] = [
  { channel: "27", assignments: [{ source: "nx-jikkyo", channelId: "jk1" }] },
  { channel: "26", assignments: [{ source: "nx-jikkyo", channelId: "jk2" }] },
  {
    channel: "BS15_0",
    assignments: [{ source: "nx-jikkyo", channelId: "jk101" }],
  },
];

describe("LIVE_COMMENT_DEFAULT_REGIONS", () => {
  it("どの地域も、取得元は 1 種類で各 mapping の assignments は 1 件", () => {
    for (const region of LIVE_COMMENT_DEFAULT_REGIONS) {
      for (const mapping of region.mappings) {
        expect(mapping.assignments).toHaveLength(1);
      }
      const sources = new Set(region.mappings.flatMap((m) => m.assignments.map((a) => a.source)));
      expect(sources.size).toBe(1);
    }
  });

  it("どの assignment の channelId も、その取得元で有効な形式", () => {
    for (const region of LIVE_COMMENT_DEFAULT_REGIONS) {
      for (const mapping of region.mappings) {
        for (const { source, channelId } of mapping.assignments) {
          expect(isValidChannelId(source, channelId)).toBe(true);
        }
      }
    }
  });
});

describe("planDefaultApply", () => {
  it("mirakc に存在する channel をすべて追加対象にする", () => {
    const existing = new Set(["27", "26", "BS15_0"]);
    const plan = planDefaultApply(defaults, existing, []);
    expect(plan.adds.map((a) => a.channel)).toEqual(["27", "26", "BS15_0"]);
    expect(plan.skipped).toEqual([]);
  });

  const reg = (
    channel: string,
    assignments: { source: "nx-jikkyo" | "nicolive"; channelId: string }[],
    enabled = true,
  ) => ({ channel, assignments, enabled });

  it("登録済みと channel・source・channelId が一致する既定値は追加せず、skip にも入れない", () => {
    const plan = planDefaultApply([defaults[0]], new Set(["27"]), [
      reg("27", [{ source: "nx-jikkyo", channelId: "jk1" }]),
    ]);
    expect(plan.adds).toEqual([]);
    expect(plan.skipped).toEqual([]);
  });

  it("登録済みが enabled: false でも追加しない", () => {
    const plan = planDefaultApply([defaults[0]], new Set(["27"]), [
      reg("27", [{ source: "nx-jikkyo", channelId: "jk1" }], false),
    ]);
    expect(plan.adds).toEqual([]);
    expect(plan.skipped).toEqual([]);
  });

  it("同じ局で取得元が違う登録済みがあっても追加する", () => {
    const plan = planDefaultApply([defaults[0]], new Set(["27"]), [
      reg("27", [{ source: "nicolive", channelId: "jk1" }]),
    ]);
    expect(plan.adds.map((a) => a.channel)).toEqual(["27"]);
  });

  it("同じ局・同じ取得元で channelId が違う登録済みがあっても追加する", () => {
    const plan = planDefaultApply([defaults[0]], new Set(["27"]), [
      reg("27", [{ source: "nx-jikkyo", channelId: "jk9" }]),
    ]);
    expect(plan.adds.map((a) => a.channel)).toEqual(["27"]);
  });

  it("別の局に同じ source・channelId が登録済みでも追加する", () => {
    const plan = planDefaultApply([defaults[0]], new Set(["27"]), [
      reg("26", [{ source: "nx-jikkyo", channelId: "jk1" }]),
    ]);
    expect(plan.adds.map((a) => a.channel)).toEqual(["27"]);
  });

  it("assignments が複数ある既定値は、登録済みの分だけを除いて追加する", () => {
    const multi: LiveCommentDefaultMapping = {
      channel: "27",
      assignments: [
        { source: "nx-jikkyo", channelId: "jk1" },
        { source: "nicolive", channelId: "jk1" },
      ],
    };
    const plan = planDefaultApply([multi], new Set(["27"]), [
      reg("27", [{ source: "nx-jikkyo", channelId: "jk1" }]),
    ]);
    expect(plan.adds).toEqual([
      {
        channel: "27",
        assignments: [{ source: "nicolive", channelId: "jk1" }],
        enabled: true,
      },
    ]);
  });

  it("mirakc に存在しない channel は skip する", () => {
    // BS15_0 は存在しない (BS 未設定)
    const existing = new Set(["27", "26"]);
    const plan = planDefaultApply(defaults, existing, []);
    expect(plan.adds.map((a) => a.channel)).toEqual(["27", "26"]);
    expect(plan.skipped).toEqual(["BS15_0"]);
  });

  it("追加は enabled を true にする", () => {
    const plan = planDefaultApply([defaults[0]], new Set(["27"]), []);
    expect(plan.adds[0].enabled).toBe(true);
  });

  it("assignments はコピーする (データの配列を共有しない)", () => {
    const plan = planDefaultApply([defaults[0]], new Set(["27"]), []);
    expect(plan.adds[0].assignments).not.toBe(defaults[0].assignments);
    expect(plan.adds[0].assignments).toEqual(defaults[0].assignments);
  });
});

describe("applyDefaultMappings", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const existing = new Set(["27", "26", "BS15_0"]);

  it("取り直しは 1 回で、plan の順に 1 件ずつ追加し、件数を返す", async () => {
    const fetchRegistered = vi.fn(async () => []);
    const add = vi.fn(async (_input: LiveCommentMappingInput) => undefined);
    const result = await applyDefaultMappings({
      defaults,
      existingChannelIds: existing,
      fetchRegistered,
      add,
    });
    expect(result).toEqual({ added: 3, failed: false });
    expect(fetchRegistered).toHaveBeenCalledTimes(1);
    expect(add.mock.calls.map(([input]) => input.channel)).toEqual(["27", "26", "BS15_0"]);
  });

  it("取り直した登録済みと同じ対応は追加しない", async () => {
    const add = vi.fn(async (_input: LiveCommentMappingInput) => undefined);
    const result = await applyDefaultMappings({
      defaults,
      existingChannelIds: existing,
      fetchRegistered: async () => [
        { channel: "27", assignments: [{ source: "nx-jikkyo", channelId: "jk1" }] },
      ],
      add,
    });
    expect(result).toEqual({ added: 2, failed: false });
    expect(add.mock.calls.map(([input]) => input.channel)).toEqual(["26", "BS15_0"]);
  });

  it("取り直しに失敗したら、何も追加せず failed を返し、原因を console.error に残す", async () => {
    const error = new Error("fail");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const add = vi.fn(async (_input: LiveCommentMappingInput) => undefined);
    const result = await applyDefaultMappings({
      defaults,
      existingChannelIds: existing,
      fetchRegistered: async () => {
        throw error;
      },
      add,
    });
    expect(result).toEqual({ added: 0, failed: true });
    expect(add).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith("failed to fetch live comment mappings:", error);
  });

  it("追加が途中で失敗したら、そこで止めて追加済みの件数と failed を返し、原因を console.error に残す", async () => {
    const error = new Error("fail");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const add = vi.fn(async (input: LiveCommentMappingInput) => {
      if (input.channel === "26") {
        throw error;
      }
    });
    const result = await applyDefaultMappings({
      defaults,
      existingChannelIds: existing,
      fetchRegistered: async () => [],
      add,
    });
    expect(result).toEqual({ added: 1, failed: true });
    expect(add).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenCalledWith("failed to add live comment mapping:", error);
  });

  it("追加するものが無ければ、add を呼ばず { added: 0, failed: false }", async () => {
    const add = vi.fn(async (_input: LiveCommentMappingInput) => undefined);
    const result = await applyDefaultMappings({
      defaults,
      existingChannelIds: new Set(),
      fetchRegistered: async () => [],
      add,
    });
    expect(result).toEqual({ added: 0, failed: false });
    expect(add).not.toHaveBeenCalled();
  });
});
