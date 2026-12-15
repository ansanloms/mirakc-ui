import { userEvent, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import RecordingsTemplate from "./Recordings.tsx";
import ProgramDetailPanel from "../organisms/Program/DetailPanel.tsx";
import {
  buildRecordingHistory,
  buildRecordingSchedules,
  sampleServices,
} from "../../lib/fixtures.ts";
import { nowEpochMs, zonedFromEpochMs } from "../../lib/datetime.ts";
import { withContentFrame, withRouter } from "../../lib/storybook.tsx";
import { t } from "../../locales/i18n.ts";

const now = nowEpochMs();
const schedules = buildRecordingSchedules(now);

const meta = {
  title: "templates/Recordings",
  component: RecordingsTemplate,
  parameters: { layout: "fullscreen" },
  decorators: [withContentFrame, withRouter],
  args: {
    status: "ready",
    onRetry: () => {},
    schedules,
    services: sampleServices,
    currentEpochMs: now,
    onSelect: () => {},
    onCancel: () => Promise.resolve(),
    onOpenProgramGuide: () => {},
  },
} satisfies Meta<typeof RecordingsTemplate>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 「これから」と「終了」の 2 つの節。録画中の行は「取り消す」を持たない。 */
export const Default: Story = {};

/** mirakc の履歴がある。予約と重なる番組は 1 つになり、失敗には理由が出る。 */
export const WithHistory: Story = { args: { history: buildRecordingHistory(now) } };

/** 履歴だけがあり、予約が無い。「終了」の節だけが出る。 */
export const HistoryOnly: Story = { args: { schedules: [], history: buildRecordingHistory(now) } };

/** 予約が 0 件。 */
export const Empty: Story = { args: { schedules: [] } };

/** 取得中。 */
export const Loading: Story = { args: { status: "loading", schedules: undefined } };

/** 取得に失敗した。 */
export const LoadFailed: Story = { args: { status: "error", schedules: undefined } };

/** 「これから」が 0 件で、終了だけがある。 */
export const FinishedOnly: Story = {
  args: { schedules: schedules.filter((s) => s.state === "finished" || s.state === "failed") },
};

/** 終了が無い。「終了」の節は出ない。 */
export const UpcomingOnly: Story = {
  args: { schedules: schedules.filter((s) => s.state !== "finished" && s.state !== "failed") },
};

/** 局の一覧が取れなかった。局名とバッジなしで出る。 */
export const WithoutServices: Story = { args: { services: undefined } };

/** 取り消しを押して、確認のダイアログを開いたところ。 */
export const CancelConfirm: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getAllByRole("button", { name: t("recordings.cancel") })[0],
    );
  },
};

/** 確定を押して、結果を待っているところ。両方のボタンが無効になる。 */
export const CancelPending: Story = {
  args: { onCancel: () => new Promise(() => {}) },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getAllByRole("button", { name: t("recordings.cancel") })[0],
    );
    await userEvent.click(
      within(within(canvasElement).getByRole("dialog")).getByRole("button", {
        name: t("recordings.cancel"),
      }),
    );
  },
};

/** 番組詳細のパネルを開いた状態 (幅 1440)。一覧の右端に重なる。一覧は重なる分だけ左へ避ける。 */
export const PanelOpen: Story = {
  render: (args) => (
    <RecordingsTemplate {...args}>
      <ProgramDetailPanel
        open
        modal={false}
        program={schedules[0].program}
        service={sampleServices[0]}
        recordingSchedule={schedules[0]}
        addRecordingSchedule={() => {}}
        removeRecordingSchedule={() => {}}
        loading={false}
        currentDate={zonedFromEpochMs(now)}
        onClose={() => {}}
      />
    </RecordingsTemplate>
  ),
};

/** 番組詳細のシートを開いた状態 (幅 800・390)。右端に付く全高のパネルで、幕が出る。 */
export const SheetOpen: Story = {
  render: (args) => (
    <RecordingsTemplate {...args}>
      <ProgramDetailPanel
        open
        modal
        program={schedules[0].program}
        service={sampleServices[0]}
        recordingSchedule={schedules[0]}
        addRecordingSchedule={() => {}}
        removeRecordingSchedule={() => {}}
        loading={false}
        currentDate={zonedFromEpochMs(now)}
        onClose={() => {}}
      />
    </RecordingsTemplate>
  ),
};
