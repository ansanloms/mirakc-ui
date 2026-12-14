import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import RecordingStatusBadge from "./RecordingStatusBadge.tsx";
import { t } from "../../locales/i18n.ts";

describe("RecordingStatusBadge", () => {
  it("state を対応するラベルのバッジで表示する", () => {
    const cases = [
      ["scheduled", "program.recordingStatus.scheduled"],
      ["tracking", "program.recordingStatus.tracking"],
      ["recording", "program.recordingStatus.recording"],
      ["rescheduling", "program.recordingStatus.rescheduling"],
      ["finished", "program.recordingStatus.finished"],
      ["failed", "program.recordingStatus.failed"],
    ] as const;
    for (const [state, key] of cases) {
      const { unmount } = render(<RecordingStatusBadge state={state} />);
      expect(screen.getByText(t(key))).toBeTruthy();
      unmount();
    }
  });

  it("rescheduling と failed は同じ種類 (warn) で表示する", () => {
    const a = render(<RecordingStatusBadge state="rescheduling" />);
    const v = a.container.querySelector("span")?.getAttribute("data-variant");
    a.unmount();
    const b = render(<RecordingStatusBadge state="failed" />);
    expect(v).toBe("warn");
    expect(b.container.querySelector("span")?.getAttribute("data-variant")).toBe("warn");
  });

  it("size を Badge に通す", () => {
    const md = render(<RecordingStatusBadge state="scheduled" />);
    const mdClass = md.container.querySelector("span")?.className;
    md.unmount();
    const sm = render(<RecordingStatusBadge state="scheduled" size="sm" />);
    expect(sm.container.querySelector("span")?.className).not.toBe(mdClass);
  });

  it("recording のみ点滅ドット (内包 span) を持つ", () => {
    const rec = render(<RecordingStatusBadge state="recording" />);
    expect(rec.container.querySelector("span > span")).toBeTruthy();
    rec.unmount();

    const res = render(<RecordingStatusBadge state="scheduled" />);
    expect(res.container.querySelector("span > span")).toBeNull();
  });
});
