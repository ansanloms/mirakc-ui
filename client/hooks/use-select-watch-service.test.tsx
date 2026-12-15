import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import type { components } from "../lib/api/schema.d.ts";
import { defaultWatchSearch } from "../lib/watch-search.ts";
import { useSelectWatchService } from "./use-select-watch-service.ts";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

type Service = components["schemas"]["MirakurunService"];

beforeEach(() => {
  navigate.mockReset();
});

describe("useSelectWatchService", () => {
  it("選んだ局の視聴ページへ、既定の search と selected state で遷移する", () => {
    const { result } = renderHook(() => useSelectWatchService());
    result.current({ id: 3273601024 } as Service);
    expect(navigate).toHaveBeenCalledWith({
      to: "/watch/$serviceId",
      params: { serviceId: "3273601024" },
      search: defaultWatchSearch,
      state: { selected: true },
    });
  });
});
