import type { Meta, StoryObj } from "@storybook/react-vite";
import ProgramTable from "./Table.tsx";
import { withDemoLogos, withRouter } from "../../../lib/storybook.tsx";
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

/** 局ロゴのある局。見出しはロゴ、無い局は局番号を出す (画像は story が差し替えた自作の 72x36)。 */
export const WithLogos: Story = {
  decorators: [withDemoLogos],
  args: {
    services: demoServices.map((service, i) => ({ ...service, hasLogoData: i % 2 === 0 })),
  },
};

/** 局が 1 つのとき。列は画面の幅に伸びず、右は空く。 */
export const SingleService: Story = {
  args: {
    services: demoServices.slice(0, 1),
    programs: demoPrograms.filter((program) => program.serviceId === demoServices[0].serviceId),
    recordingSchedules: [],
  },
};

/** 局はあるが番組が 0 件。表の代わりに空の表示を出す。 */
export const NoPrograms: Story = { args: { programs: [] } };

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

/** 1 分・5 分・10 分・15 分の番組が続く列。中身が入るまで、その時間帯の行を全列で伸ばす。 */
export const ShortPrograms: Story = {
  args: {
    services: demoServices.slice(0, 2),
    programs: [
      ...[1, 5, 10, 15, 5, 10].map((minutes, index) => ({
        ...demoPrograms[index],
        id: 9000 + index,
        name: `${minutes}分の番組 ${index + 1}`,
        serviceId: demoServices[0].serviceId,
        startAt: fromMs + [0, 1, 6, 16, 31, 36][index] * 60 * 1000,
        duration: minutes * 60 * 1000,
      })),
      ...[0, 30, 60].map((minute, index) => ({
        ...demoPrograms[index],
        id: 9100 + index,
        name: `隣の局の 30 分 ${index + 1}`,
        serviceId: demoServices[1].serviceId,
        startAt: fromMs + minute * 60 * 1000,
        duration: 30 * 60 * 1000,
      })),
    ],
    recordingSchedules: [],
  },
};

/** 現在時刻の直後に短い番組が続く列。線もチップも行を伸ばさず、チップの縦の中央は線に合う。 */
export const ShortProgramsNow: Story = {
  ...ShortPrograms,
  args: {
    ...ShortPrograms.args,
    currentDate: zonedFromEpochMs(fromMs + 3 * 60 * 1000 + 20 * 1000),
  },
};
