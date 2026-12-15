import type { Meta, StoryObj } from "@storybook/react-vite";
import { buildRecordingSchedules, sampleServices } from "../../../lib/fixtures.ts";
import { nowEpochMs, zonedFromEpochMs } from "../../../lib/datetime.ts";
import RecordingScheduleRow from "./ScheduleRow.tsx";

// 今日の 20:00 から始まる予約を基準にし、開いた時刻に依らず「今日」の表記を出す。
const now = nowEpochMs();
const todayEvening = zonedFromEpochMs(now).with({
  hour: 20,
  minute: 0,
  second: 0,
  millisecond: 0,
}).epochMilliseconds;
const base = buildRecordingSchedules(now)[0];
const schedule = { ...base, program: { ...base.program, startAt: todayEvening } };

const meta = {
  title: "organisms/Recordings/ScheduleRow",
  component: RecordingScheduleRow,
  decorators: [
    (Story) => (
      <ul style={{ margin: 0, padding: 24, maxWidth: 720, listStyle: "none" }}>
        <Story />
      </ul>
    ),
  ],
  args: {
    schedule,
    service: sampleServices[0],
    currentEpochMs: now,
    onSelect: () => {},
    onCancel: () => {},
  },
} satisfies Meta<typeof RecordingScheduleRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 予約済み。バッジは出ず、今日の時刻は「今日」で出る。 */
export const Scheduled: Story = {};

/** 今日ではない日。「M/d(曜)」で出る。 */
export const OtherDay: Story = {
  args: {
    schedule: {
      ...schedule,
      program: { ...schedule.program, startAt: todayEvening + 72 * 3600 * 1000 },
    },
  },
};

/** 録画中。「録画中」のバッジだけで、「取り消す」は出さない。 */
export const Recording: Story = {
  args: { schedule: { ...schedule, state: "recording" }, onCancel: undefined },
};

/** 終了した予約 (録画済み)。 */
export const Finished: Story = {
  args: { schedule: { ...schedule, state: "finished" }, onCancel: undefined },
};

/** 失敗した予約。理由が無いので、理由の行は出ない。 */
export const Failed: Story = {
  args: { schedule: { ...schedule, state: "failed" }, onCancel: undefined },
};

/** 失敗した予約で、理由がある。題の下に 1 行で出る。 */
export const FailedWithReason: Story = {
  args: {
    schedule: {
      ...schedule,
      state: "failed",
      failedReason: { type: "start-recording-failed", message: "no tuner" },
    },
    onCancel: undefined,
  },
};

/** 番組名が長い。折り返しても「取り消す」が行からはみ出さない。 */
export const LongTitle: Story = {
  args: {
    schedule: {
      ...schedule,
      program: {
        ...schedule.program,
        name: "【新】連続ドラマ「よあけの街で君を待つ」第12話 最終回スペシャル 拡大 90 分 ～ 二人が選んだ未来 ～[字][デ]",
      },
    },
  },
};

/** 局が分からない。バッジと局名を出さない。 */
export const NoService: Story = { args: { service: undefined } };

/** 番組名が無い。 */
export const NoName: Story = {
  args: { schedule: { ...schedule, program: { ...schedule.program, name: "" } } },
};
