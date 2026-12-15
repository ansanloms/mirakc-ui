import type { Meta, StoryObj } from "@storybook/react-vite";
import ProgramCell from "./Cell.tsx";
import { GENRES } from "../../../lib/genre.ts";
import { sampleProgram } from "../../../lib/fixtures.ts";

const MINUTE_MS = 60 * 1000;

/** 表と同じ縮尺 (1 分 = 0.3rem) で、番組の長さぶんの高さの枠に入れる。中身が入らなければ枠が伸びる。 */
function Frame({ minutes, children }: { minutes: number; children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "24rem",
        display: "flex",
        flexDirection: "column",
        minHeight: `calc(0.3rem * ${minutes} - 2px)`,
        background: "var(--color-surface)",
      }}
    >
      {children}
    </div>
  );
}

const meta = {
  title: "molecules/Program/Cell",
  component: ProgramCell,
  args: {
    program: { ...sampleProgram, duration: 60 * MINUTE_MS },
    now: sampleProgram.startAt - MINUTE_MS,
    onSelect: () => {},
  },
  decorators: [
    (Story, context) => (
      <Frame minutes={context.args.program.duration / MINUTE_MS}>
        <Story />
      </Frame>
    ),
  ],
} satisfies Meta<typeof ProgramCell>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 開始時刻・記号・状態のバッジ・番組名を出す。 */
export const Normal: Story = {
  args: {
    program: { ...sampleProgram, name: "報道ステーション[新][字]", duration: 60 * MINUTE_MS },
  },
};

/** 10 分。長さによらず同じ中身を出し、枠 (表の行) を中身の高さまで伸ばす。 */
export const Short: Story = {
  args: { program: { ...sampleProgram, duration: 10 * MINUTE_MS } },
};

/** 4 分。 */
export const Tiny: Story = {
  args: { program: { ...sampleProgram, duration: 4 * MINUTE_MS } },
};

export const Reserved: Story = { args: { state: "scheduled" } };

/** 番組名がセルに収まらない予約。番組名は余白の内側で隠れ、枠に重ならない。 */
export const LongTitle: Story = {
  args: {
    state: "scheduled",
    program: {
      ...sampleProgram,
      name: "とても長い番組名の特別番組スペシャル 拡大版 2 時間 ドラマ 映画 ニュース 速報 続報 まとめ",
      duration: 18 * MINUTE_MS,
    },
  },
};

export const Recording: Story = { args: { state: "recording" } };

/** 予約の枠のまま、印を再予約中のバッジにする。 */
export const Rescheduling: Story = { args: { state: "rescheduling" } };

/** 枠は付けず、見出しの行の右端に録画済みのバッジを出す。 */
export const Finished: Story = { args: { state: "finished" } };

/** 枠は付けず、見出しの行の右端に失敗のバッジを出す。 */
export const Failed: Story = { args: { state: "failed" } };

/** 6 つの状態を並べる。狭い列 (16.8rem) でもバッジがはみ出さないことを見る。 */
export const States: Story = {
  decorators: [
    (_Story, context) => (
      <div style={{ display: "grid", gap: "0.8rem", gridTemplateColumns: "repeat(3, 16.8rem)" }}>
        {(
          ["scheduled", "tracking", "recording", "rescheduling", "finished", "failed"] as const
        ).map((state) => (
          <div
            key={state}
            style={{
              display: "flex",
              flexDirection: "column",
              minHeight: "6rem",
              background: "var(--color-surface)",
            }}
          >
            <ProgramCell
              {...context.args}
              state={state}
              program={{ ...context.args.program, duration: 20 * MINUTE_MS }}
            />
          </div>
        ))}
      </div>
    ),
  ],
};

/** 終わった番組。ジャンルの色をやめる。 */
export const Past: Story = {
  args: { now: sampleProgram.startAt + 2 * 60 * MINUTE_MS },
};

/** 全ジャンルの色。 */
export const Genres: Story = {
  decorators: [
    (_Story, context) => (
      <div style={{ display: "grid", gap: "0.8rem", gridTemplateColumns: "repeat(4, 24rem)" }}>
        {GENRES.map((genre) => (
          <Frame key={genre.key} minutes={30}>
            <ProgramCell
              {...context.args}
              program={{
                ...context.args.program,
                duration: 30 * MINUTE_MS,
                genres: [{ lv1: genre.lv1, lv2: 0, un1: 0, un2: 0 }],
              }}
            />
          </Frame>
        ))}
      </div>
    ),
  ],
};
