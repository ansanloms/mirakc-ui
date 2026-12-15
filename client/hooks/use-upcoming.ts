import { useMemo } from "react";
import type { components } from "../lib/api/schema.d.ts";
import { buildUpcoming } from "../lib/keyword-preview.ts";

type Program = components["schemas"]["MirakurunProgram"];
type Service = components["schemas"]["MirakurunService"];

/** キーワードのプレビューに使う、これから放送される番組を組む。 */
export function useUpcoming(
  programs: Program[] | undefined,
  services: Service[] | undefined,
  currentEpochMs: number,
) {
  return useMemo(
    () => buildUpcoming(programs ?? [], services ?? [], currentEpochMs),
    [programs, services, currentEpochMs],
  );
}
