import type { LiveCommentMapping, LiveCommentMappingInput } from "../lib/live-comment-settings.ts";

export const liveCommentMappingInputExample: LiveCommentMappingInput = {
  channel: "27",
  assignments: [
    { source: "nicolive", channelId: "ch2646436" },
    { source: "nx-jikkyo", channelId: "jk1" },
  ],
  enabled: true,
};

export const liveCommentMappingExample: LiveCommentMapping = {
  id: "0f9a1b2c-3d4e-4f60-8182-93a4b5c6d7e8",
  ...liveCommentMappingInputExample,
  createdAt: 1767225600000,
};
