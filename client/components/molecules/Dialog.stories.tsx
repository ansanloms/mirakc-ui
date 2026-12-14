import type { Meta, StoryObj } from "@storybook/react-vite";
import Button from "../atoms/Button.tsx";
import Input from "../atoms/Input.tsx";
import Field from "./Field.tsx";
import Dialog from "./Dialog.tsx";

const meta = {
  title: "molecules/Dialog",
  component: Dialog,
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    title: "キーワードを追加",
    onClose: () => {},
    children: (
      <Field label="キーワード">{(control) => <Input {...control} placeholder="ニュース" />}</Field>
    ),
    footer: (
      <>
        <Button>キャンセル</Button>
        <Button variant="primary">保存</Button>
      </>
    ),
  },
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 頭・本体・足。 */
export const Default: Story = {};

/** 足が無い。 */
export const NoFooter: Story = { args: { footer: undefined } };

/** 本体が画面より長い。頭と足は動かず、本体だけがスクロールする。 */
export const LongBody: Story = {
  args: {
    children: Array.from({ length: 24 }, (_, index) => (
      <Field key={index} label={`項目 ${index + 1}`}>
        {(control) => <Input {...control} />}
      </Field>
    )),
  },
};

/** 題が長い。 */
export const LongTitle: Story = {
  args: {
    title: "とても長い題のダイアログ。題は 1 行に収まらないときは折り返し、閉じるボタンは右に残る",
  },
};

/** `form` を渡すと、足の保存ボタンで送信できる。 */
export const AsForm: Story = {
  args: {
    form: { onSubmit: (event) => event.preventDefault() },
    footer: (
      <>
        <Button>キャンセル</Button>
        <Button type="submit" variant="primary">
          保存
        </Button>
      </>
    ),
  },
};

/** `dismissible={false}`。Esc・幕・閉じるボタンで閉じない。 */
export const NotDismissible: Story = { args: { dismissible: false } };
