import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import ProgramDetail from "./ProgramDetail.tsx";
import { buildRecordingSchedules, buildSamplePrograms, sampleServices } from "../lib/fixtures.ts";
import { renderWithRouter } from "../lib/test-router.tsx";
import { t } from "../locales/i18n.ts";

const now = Temporal.Instant.from("2026-06-10T12:00:00Z").epochMilliseconds;
const programs = buildSamplePrograms(now);
const schedules = buildRecordingSchedules(now);

const queries = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}));
const media = vi.hoisted(() => ({ wide: true }));
const mutations = vi.hoisted(() => ({
  add: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("../hooks/use-program-queries.ts", () => ({
  useProgramQueries: () => queries.value,
}));
vi.mock("../hooks/use-now.ts", () => ({ useNow: () => now }));
vi.mock("../hooks/use-media-query.ts", () => ({ useMediaQuery: () => media.wide }));
vi.mock("../lib/api/client.ts", () => ({
  $api: {
    useMutation: (method: string) => ({
      mutateAsync: method === "post" ? mutations.add : mutations.remove,
      isPending: false,
    }),
  },
}));

function setQueries(data: { programs: unknown[]; schedules: unknown[] }) {
  queries.value = {
    services: { data: sampleServices },
    programs: { data: data.programs, isPending: false },
    recordingSchedules: { data: data.schedules, isPending: false },
  };
}

function setup(programId: number | undefined, fallbackPrograms?: (typeof programs)[number][]) {
  const onClose = vi.fn();
  const queryClient = new QueryClient();
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  renderWithRouter(
    <QueryClientProvider client={queryClient}>
      <ProgramDetail programId={programId} onClose={onClose} fallbackPrograms={fallbackPrograms} />
    </QueryClientProvider>,
  );
  return { onClose, invalidate };
}

/** route が URL の program を外して閉じるのと同じ形で、外のボタンから programId を外す。 */
function WithCloseButton(props: { programId: number }) {
  const [programId, setProgramId] = useState<number | undefined>(props.programId);
  return (
    <>
      <button type="button" onClick={() => setProgramId(undefined)}>
        外から閉じる
      </button>
      <ProgramDetail programId={programId} onClose={() => setProgramId(undefined)} />
    </>
  );
}

describe("ProgramDetail", () => {
  beforeEach(() => {
    setQueries({ programs, schedules: [] });
    media.wide = true;
    mutations.add.mockReset().mockResolvedValue(undefined);
    mutations.remove.mockReset().mockResolvedValue(undefined);
  });

  it("programId が無ければ開かない", async () => {
    setup(undefined);
    // router の解決を待ってから、パネルが無いことを確かめる。
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByLabelText(t("program.detail.label"))).toBeNull();
  });

  it("programId の番組を番組表から引いて出す", async () => {
    setup(programs[0].id);
    expect(await screen.findByLabelText(t("program.detail.label"))).toBeTruthy();
    expect(screen.getByText(programs[0].name!)).toBeTruthy();
  });

  it("番組表に無ければ、予約が持つ番組で出す", async () => {
    setQueries({ programs: [], schedules });
    setup(schedules[0].program.id);
    expect(await screen.findByText(schedules[0].program.name!)).toBeTruthy();
  });

  it("番組表にも予約にも無ければ、fallbackPrograms の番組で出す", async () => {
    setQueries({ programs: [], schedules: [] });
    setup(schedules[0].program.id, [schedules[0].program]);
    expect(await screen.findByText(schedules[0].program.name!)).toBeTruthy();
  });

  it("どこにも無い番組は開かない", async () => {
    setup(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByLabelText(t("program.detail.label"))).toBeNull();
  });

  it("閉じるボタンで onClose が発火する", async () => {
    const { onClose } = setup(programs[0].id);
    fireEvent.click(await screen.findByRole("button", { name: t("common.close") }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe("トースト", () => {
    // 録画予約は未開始の番組だけにできる。
    const unreserved = programs.find(
      (p) => p.startAt > now && !schedules.some((s) => s.program.id === p.id),
    )!;
    const reserved = schedules.find((s) => s.program.startAt > now)!.program;

    async function clickReserve() {
      const view = setup(unreserved.id);
      fireEvent.click(await screen.findByRole("button", { name: t("program.detail.reserve") }));
      return view;
    }

    async function clickCancel() {
      setQueries({ programs: [], schedules });
      const view = setup(reserved.id);
      fireEvent.click(
        await screen.findByRole("button", { name: t("program.detail.cancelReserve") }),
      );
      return view;
    }

    const schedulesKey = { queryKey: ["get", "/recording/schedules"] };

    it("予約できたら成功のトーストを出し、予約の一覧を取り直す", async () => {
      const { invalidate } = await clickReserve();
      const toast = await screen.findByRole("status");
      expect(toast.textContent).toContain(t("program.detail.toast.reserved"));
      await waitFor(() => expect(invalidate).toHaveBeenCalledWith(schedulesKey));
    });

    it("予約できなかったら失敗のトーストを出し、取り直さず、原因を console.error に残す", async () => {
      const error = new Error("x");
      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
      mutations.add.mockRejectedValue(error);
      const { invalidate } = await clickReserve();
      const toast = await screen.findByRole("alert");
      expect(toast.textContent).toContain(t("program.detail.toast.reserveFailed"));
      expect(spy).toHaveBeenCalledWith(expect.any(String), error);
      expect(invalidate).not.toHaveBeenCalled();
      spy.mockRestore();
    });

    it("取り消せたら成功のトーストを出し、予約の一覧を取り直す", async () => {
      const { invalidate } = await clickCancel();
      const toast = await screen.findByRole("status");
      expect(toast.textContent).toContain(t("program.detail.toast.cancelled"));
      await waitFor(() => expect(invalidate).toHaveBeenCalledWith(schedulesKey));
    });

    it("取り消せなかったら失敗のトーストを出し、取り直さず、原因を console.error に残す", async () => {
      const error = new Error("x");
      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
      mutations.remove.mockRejectedValue(error);
      const { invalidate } = await clickCancel();
      const toast = await screen.findByRole("alert");
      expect(toast.textContent).toContain(t("program.detail.toast.cancelFailed"));
      expect(spy).toHaveBeenCalledWith(expect.any(String), error);
      expect(invalidate).not.toHaveBeenCalled();
      spy.mockRestore();
    });

    it("シート (狭い幅) では、トーストが dialog の中に出る", async () => {
      media.wide = false;
      await clickReserve();
      const toast = await screen.findByRole("status");
      expect(toast.closest("dialog")).not.toBeNull();
    });

    describe.each([
      { name: "パネル (広い幅)", wide: true, container: "aside" },
      { name: "シート (狭い幅)", wide: false, container: "dialog" },
    ])("閉じた後 ($name)", ({ wide, container }) => {
      async function reserveThenClose() {
        media.wide = wide;
        renderWithRouter(
          <QueryClientProvider client={new QueryClient()}>
            <WithCloseButton programId={unreserved.id} />
          </QueryClientProvider>,
        );
        fireEvent.click(await screen.findByRole("button", { name: t("program.detail.reserve") }));
        const open = await screen.findByRole("status");
        // 開いている間は 1 つで、パネルの中にある。
        expect(screen.getAllByRole("status")).toHaveLength(1);
        expect(open.closest(container)).not.toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "外から閉じる" }));
      }

      it("トーストは残り、パネルの外に 1 つだけ描かれる", async () => {
        await reserveThenClose();
        await waitFor(() => {
          const toasts = screen.getAllByRole("status");
          expect(toasts).toHaveLength(1);
          expect(toasts[0].textContent).toContain(t("program.detail.toast.reserved"));
          expect(toasts[0].closest(container)).toBeNull();
        });
      });
    });
  });
});
