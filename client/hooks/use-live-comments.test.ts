import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { toLiveComment, useLiveComments } from "./use-live-comments.ts";
import { formatHm } from "../lib/datetime.ts";
import type { CommentSourceId, SourceComment } from "../../server/lib/comments/types.ts";

afterEach(() => {
  cleanup();
});

class FakeEventSource {
  static instances: FakeEventSource[] = [];

  listeners = new Map<string, Set<(event: MessageEvent) => void>>();
  onerror: ((event: Event) => void) | null = null;
  closed = false;
  readyState = 0;
  readonly url: string;

  constructor(url: string) {
    this.url = url;
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: (event: MessageEvent) => void) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(listener);
  }

  close() {
    this.closed = true;
  }

  emit(type: string, data: string) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(new MessageEvent(type, { data }));
    }
  }
}

function setup(serviceId: number | undefined, opts: { limit?: number } = {}) {
  FakeEventSource.instances = [];
  const createEventSource = (url: string) => new FakeEventSource(url) as unknown as EventSource;
  const view = renderHook(
    (props: { serviceId: number | undefined }) =>
      useLiveComments(props.serviceId, { createEventSource, ...opts }),
    { initialProps: { serviceId } },
  );
  return { view, instances: FakeEventSource.instances };
}

function commentOf(id: string, source: CommentSourceId, text: string): SourceComment {
  return { id, source, at: 1718240401_000, text };
}

describe("useLiveComments", () => {
  it("serviceId が無ければ接続しない", () => {
    const { view, instances } = setup(undefined);
    expect(instances.length).toBe(0);
    expect(view.result.current.status).toBe("idle");
  });

  it("接続を張った直後は connecting で、sources が届いたら connected", () => {
    const { view, instances } = setup(10);
    expect(view.result.current.status).toBe("connecting");
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive"]));
    });
    expect(view.result.current.status).toBe("connected");
  });

  it("エラーで disconnected、sources の再送で connected に戻る", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive"]));
    });
    act(() => {
      instances[0].onerror?.(new Event("error"));
    });
    expect(view.result.current.status).toBe("disconnected");
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive"]));
    });
    expect(view.result.current.status).toBe("connected");
  });

  it("CLOSED の error は failed、CONNECTING の error は disconnected", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].readyState = 2;
      instances[0].onerror?.(new Event("error"));
    });
    expect(view.result.current.status).toBe("failed");

    const second = setup(10);
    act(() => {
      second.instances[0].readyState = 0;
      second.instances[0].onerror?.(new Event("error"));
    });
    expect(second.view.result.current.status).toBe("disconnected");
  });

  it("failed から reconnect で connecting、sources で connected", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].readyState = 2;
      instances[0].onerror?.(new Event("error"));
    });
    act(() => {
      view.result.current.reconnect();
    });
    expect(view.result.current.status).toBe("connecting");
    act(() => {
      instances[1].emit("sources", JSON.stringify(["nicolive"]));
    });
    expect(view.result.current.status).toBe("connected");
  });

  it("同じ id のコメントは 1 件だけ積む (reconnect の後の送り直しも)", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].emit("comment", JSON.stringify(commentOf("a", "nicolive", "やあ")));
      instances[0].emit("comment", JSON.stringify(commentOf("a", "nicolive", "やあ")));
    });
    expect(view.result.current.comments.length).toBe(1);
    act(() => {
      view.result.current.reconnect();
    });
    act(() => {
      instances[1].emit("comment", JSON.stringify(commentOf("a", "nicolive", "やあ")));
      instances[1].emit("comment", JSON.stringify(commentOf("b", "nicolive", "次")));
    });
    expect(view.result.current.comments.map((c) => c.text)).toEqual(["やあ", "次"]);
  });

  it("reconnect は古い接続を閉じて新しい接続を開き、コメントを残す", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive"]));
      instances[0].emit("comment", JSON.stringify(commentOf("a", "nicolive", "やあ")));
      instances[0].onerror?.(new Event("error"));
    });
    act(() => {
      view.result.current.reconnect();
    });
    expect(instances[0].closed).toBe(true);
    expect(instances.length).toBe(2);
    expect(instances[1].closed).toBe(false);
    expect(view.result.current.status).toBe("connecting");
    expect(view.result.current.comments.map((c) => c.text)).toEqual(["やあ"]);
  });

  it("古い接続のイベントは状態を書き換えない", () => {
    const { view, instances } = setup(10);
    act(() => {
      view.result.current.reconnect();
    });
    act(() => {
      instances[1].emit("sources", JSON.stringify(["nicolive"]));
    });
    act(() => {
      instances[0].emit("comment", JSON.stringify(commentOf("old", "nicolive", "old")));
      instances[0].emit("sources", JSON.stringify([]));
      instances[0].onerror?.(new Event("error"));
    });
    expect(view.result.current.status).toBe("connected");
    expect(view.result.current.comments).toEqual([]);
    expect(view.result.current.sources).toEqual(["nicolive"]);
  });

  it("unmount で接続を閉じる", () => {
    const { view, instances } = setup(10);
    view.unmount();
    expect(instances[0].closed).toBe(true);
  });

  it("一覧が limit 件に達していたら、先頭より古い時刻のコメントは足さない", () => {
    const { view, instances } = setup(10, { limit: 2 });
    const at = (id: string, t: number): SourceComment => ({
      ...commentOf(id, "nicolive", id),
      at: t,
    });
    act(() => {
      instances[0].emit("comment", JSON.stringify(at("b", 2000)));
      instances[0].emit("comment", JSON.stringify(at("c", 3000)));
      instances[0].emit("comment", JSON.stringify(at("a", 1000)));
    });
    expect(view.result.current.comments.map((c) => c.text)).toEqual(["b", "c"]);
  });

  it("一覧が埋まっていなければ、古い時刻のコメントも足す", () => {
    const { view, instances } = setup(10, { limit: 3 });
    const at = (id: string, t: number): SourceComment => ({
      ...commentOf(id, "nicolive", id),
      at: t,
    });
    act(() => {
      instances[0].emit("comment", JSON.stringify(at("b", 2000)));
      instances[0].emit("comment", JSON.stringify(at("a", 1000)));
    });
    expect(view.result.current.comments.map((c) => c.text)).toEqual(["b", "a"]);
  });

  it("comment を取得元付きの LiveComment に変換して積む", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive"]));
      instances[0].emit("comment", JSON.stringify(commentOf("a", "nicolive", "やあ")));
    });
    expect(view.result.current.status).toBe("connected");
    expect(view.result.current.sources).toEqual(["nicolive"]);
    expect(view.result.current.comments).toEqual([
      {
        id: "nicolive:a",
        name: "",
        colorHue: expect.any(Number),
        text: "やあ",
        at: 1718240401_000,
        time: formatHm(1718240401_000),
        me: false,
        source: "nicolive",
      },
    ]);
  });

  it("複数取得元のコメントをフィルタせず全て積む", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive", "nx-jikkyo"]));
      instances[0].emit("comment", JSON.stringify(commentOf("a", "nicolive", "ニコ生")));
      instances[0].emit("comment", JSON.stringify(commentOf("b", "nx-jikkyo", "NX")));
    });
    expect(view.result.current.sources).toEqual(["nicolive", "nx-jikkyo"]);
    expect(view.result.current.comments.map((c) => c.text)).toEqual(["ニコ生", "NX"]);
  });

  it("sources が空なら実況非対応として切断する", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].emit("sources", JSON.stringify([]));
    });
    expect(view.result.current.status).toBe("unconfigured");
    expect(instances[0].closed).toBe(true);
  });

  it("sources 再送 (再接続) で接続を保ちコメントを捨てない", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive"]));
      instances[0].emit("comment", JSON.stringify(commentOf("a", "nicolive", "やあ")));
    });
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive", "nx-jikkyo"]));
    });
    expect(view.result.current.status).toBe("connected");
    expect(view.result.current.sources).toEqual(["nicolive", "nx-jikkyo"]);
    expect(view.result.current.comments.map((c) => c.text)).toEqual(["やあ"]);
  });

  it("serviceId が変わったら接続し直してコメントを捨てる", () => {
    const { view, instances } = setup(10);
    act(() => {
      instances[0].emit("sources", JSON.stringify(["nicolive"]));
      instances[0].emit("comment", JSON.stringify(commentOf("a", "nicolive", "old")));
    });
    expect(view.result.current.comments.length).toBe(1);

    view.rerender({ serviceId: 20 });
    expect(instances[0].closed).toBe(true);
    expect(instances.length).toBe(2);
    expect(view.result.current.comments).toEqual([]);
  });
});

describe("toLiveComment", () => {
  it("source を保持し、colorHue は author から安定導出する", () => {
    const a1 = toLiveComment({
      ...commentOf("x", "nicolive", "t"),
      author: "太郎",
    });
    const a2 = toLiveComment({
      ...commentOf("y", "nicolive", "t"),
      author: "太郎",
    });
    expect(a1.source).toBe("nicolive");
    expect(a1.colorHue).toBe(a2.colorHue);
  });

  it("at を詰める", () => {
    expect(toLiveComment(commentOf("x", "nicolive", "t")).at).toBe(1718240401_000);
  });
});
