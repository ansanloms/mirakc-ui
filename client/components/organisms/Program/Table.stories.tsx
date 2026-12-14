import type { Meta, StoryObj } from "@storybook/react-vite";
import ProgramTable from "./Table.tsx";
import { withRouter } from "../../../lib/storybook.tsx";
import { startOfHourEpochMs, zonedFromEpochMs } from "../../../lib/datetime.ts";
import { DEMO_BASE_MS, demoPrograms, demoSchedules, demoServices } from "../../../lib/fixtures.ts";

// 固定の基準時刻 (DEMO_BASE_MS) の正時を起点に 24 時間分。開いた時刻に依らず同じ見た目になる。
const fromMs = startOfHourEpochMs(DEMO_BASE_MS);
const toMs = fromMs + 24 * 60 * 60 * 1000;

const meta = {
  title: "organisms/Program/Table",
  component: ProgramTable,
  parameters: { layout: "fullscreen" },
  decorators: [
    withRouter,
    (Story) => (
      <div style={{ display: "flex", flexDirection: "column", height: "80rem" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    services: demoServices,
    programs: demoPrograms,
    recordingSchedules: demoSchedules,
    displayFromMs: fromMs,
    displayToMs: toMs,
    setProgram: () => {},
    currentDate: zonedFromEpochMs(DEMO_BASE_MS),
  },
} satisfies Meta<typeof ProgramTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 現在が表の範囲に無いときは、現在の線とチップを出さない。 */
export const NoNow: Story = {
  args: { currentDate: zonedFromEpochMs(toMs + 60 * 60 * 1000) },
};

/** 3 時間以上の番組。下へスクロールしても、時刻と番組名が局の見出しの直下に貼り付く。 */
export const LongProgram: Story = {
  args: {
    services: demoServices.slice(0, 1),
    programs: demoPrograms
      .filter((program) => program.serviceId === demoServices[0].serviceId)
      .slice(0, 1)
      .map((program) => ({
        ...program,
        name: "長い映画",
        startAt: fromMs,
        duration: 4 * 60 * 60 * 1000,
      })),
    recordingSchedules: [],
  },
  play: ({ canvasElement }) => {
    // 外枠は --hours を持つ要素。見出しの下に隠れる位置まで下げる。
    const scroll = canvasElement.querySelector<HTMLElement>("[style*='--hours']");
    if (scroll) {
      scroll.scrollTop = 320;
    }
  },
};
