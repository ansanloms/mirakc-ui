import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, screen } from "@testing-library/react";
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

vi.mock("../hooks/use-program-queries.ts", () => ({
  useProgramQueries: () => queries.value,
}));
vi.mock("../hooks/use-media-query.ts", () => ({ useMediaQuery: () => true }));
vi.mock("../lib/api/client.ts", () => ({
  $api: { useMutation: () => ({ mutateAsync: vi.fn(), isPending: false }) },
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
  renderWithRouter(
    <QueryClientProvider client={new QueryClient()}>
      <ProgramDetail programId={programId} onClose={onClose} fallbackPrograms={fallbackPrograms} />
    </QueryClientProvider>,
  );
  return { onClose };
}

describe("ProgramDetail", () => {
  beforeEach(() => {
    setQueries({ programs, schedules: [] });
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
});
