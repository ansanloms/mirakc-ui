import type { Meta, StoryObj } from "@storybook/react-vite";
import { buildRecordingSchedules, sampleServices } from "../../../lib/fixtures.ts";
import { nowEpochMs } from "../../../lib/datetime.ts";
import ResultRow from "./ResultRow.tsx";

const now = nowEpochMs();
const schedule = buildRecordingSchedules(now)[0];

const meta = {
  title: "organisms/Search/ResultRow",
  component: ResultRow,
  decorators: [
    (Story) => (
      <ul style={{ margin: 0, padding: 24, maxWidth: 720, listStyle: "none" }}>
        <Story />
      </ul>
    ),
  ],
  args: {
    program: schedule.program,
    service: sampleServices[0],
    onSelect: () => {},
  },
} satisfies Meta<typeof ResultRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 予約が無い番組。 */
export const Default: Story = {};

/** 予約済み。末尾に状態のバッジが出る。 */
export const Scheduled: Story = { args: { schedule } };

/** 録画中。 */
export const Recording: Story = { args: { schedule: { ...schedule, state: "recording" } } };

/** 番組名が長い。折り返しても、バッジが行からはみ出さない。 */
export const LongTitle: Story = {
  args: {
    schedule,
    program: {
      ...schedule.program,
      name: "【新】連続ドラマ「よあけの街で君を待つ」第12話 最終回スペシャル 拡大 90 分 ～ 二人が選んだ未来 ～[字][デ]",
    },
  },
};

/** 局が分からない。バッジと局名を出さない。 */
export const NoService: Story = { args: { service: undefined } };
