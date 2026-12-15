import type { Meta, StoryObj } from "@storybook/react-vite";
import Toast from "../../molecules/Toast.tsx";
import ProgramDetailPanel from "./DetailPanel.tsx";
import { withRouter } from "../../../lib/storybook.tsx";
import { nowEpochMs } from "../../../lib/datetime.ts";
import { sampleProgram, sampleSchedules, sampleServices } from "../../../lib/fixtures.ts";

const HOUR = 60 * 60 * 1000;
const now = nowEpochMs();

// 放送状態ごとのサンプル番組 (sampleProgram の時刻だけ差し替える)。
const upcoming = {
  ...sampleProgram,
  id: 9001,
  startAt: now + HOUR,
  duration: HOUR,
};
const airing = {
  ...sampleProgram,
  id: 9002,
  startAt: now - 20 * 60 * 1000,
  duration: HOUR,
};
const ended = {
  ...sampleProgram,
  id: 9003,
  startAt: now - 3 * HOUR,
  duration: HOUR,
};

const meta = {
  title: "organisms/Program/DetailPanel",
  parameters: { layout: "fullscreen" },
  component: ProgramDetailPanel,
  // パネルは親の右端に付くので、位置の基準になる枠を用意する。
  decorators: [
    withRouter,
    (Story) => (
      <div style={{ position: "relative", height: "70rem", background: "var(--color-bg)" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    open: true,
    modal: false,
    program: upcoming,
    service: sampleServices[0],
    loading: false,
    addRecordingSchedule: () => {},
    removeRecordingSchedule: () => {},
    onClose: () => {},
    currentEpochMs: now,
  },
} satisfies Meta<typeof ProgramDetailPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 未開始・未予約。「録画を予約」(赤) を出す。 */
export const Upcoming: Story = {};

/** 未開始・予約済。頭に予約済のバッジ、操作は「予約を取り消す」(標準のボタン)。 */
export const Reserved: Story = {
  args: { recordingSchedule: sampleSchedules[0] },
};

/** 放送中。「放送中」のバッジと「視聴」(青) を出す。録画予約は出さない。 */
export const Airing: Story = { args: { program: airing } };

/** 放送中・録画中。頭に録画中のバッジを出す。 */
export const AiringRecording: Story = {
  args: { program: airing, recordingSchedule: { ...sampleSchedules[0], state: "recording" } },
};

/** 終了。操作のボタンを出さない。 */
export const Ended: Story = { args: { program: ended } };

/** 録画済 (finished)。頭に録画済のバッジを出し、操作は無い。 */
export const Recorded: Story = {
  args: { program: ended, recordingSchedule: sampleSchedules[1] },
};

/** 記号 (字幕放送など) を持つ番組。番組名の下の段に出る。 */
export const WithMarks: Story = {
  args: { program: { ...upcoming, name: "[新][字][デ][SS]" + upcoming.name } },
};

/** 更新中。操作のボタンを無効にして回るアイコンを出す。 */
export const Loading: Story = { args: { loading: true } };

const longContent = {
  program: {
    ...upcoming,
    name: "とても長い番組名の番組。番組名は折り返して、閉じるボタンは頭の右に残る",
    description: "説明が長い番組。".repeat(120),
    extended: {
      出演者: "山田太郎 / 佐藤花子 / 鈴木一郎 / ".repeat(12),
      音楽: "作曲者の名前 ".repeat(20),
      原作: "原作者の名前",
      脚本: "脚本家の名前",
    } as unknown as Record<string, never>, // スキーマの型が `Record<string, never>` になっている。
  },
};

/** 説明と詳細が長い。頭は動かず、その下だけがスクロールする。 */
export const LongContent: Story = { args: longContent };

/** 狭い画面のシート (幅 800 と 390 で見る)。 */
export const Sheet: Story = { args: { modal: true } };

/** 狭い画面のシート。放送中。 */
export const SheetAiring: Story = { args: { modal: true, program: airing } };

/** 狭い画面のシート。内容が長い。 */
export const SheetLongContent: Story = { args: { ...longContent, modal: true } };

const toast = <Toast message="録画を予約しました" variant="success" />;

/** パネルの最前面にトースト (overlay)。 */
export const WithToast: Story = { args: { overlay: toast } };

/** シートの `<dialog>` の中にトースト。幕とシートの上に見える (幅 820 と 390 で見る)。 */
export const SheetWithToast: Story = { args: { modal: true, overlay: toast } };
