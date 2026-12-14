// CSS Modules は TS 側の `styles.foo` と揃えるため camelCase も許す。
const camelOrKebab = /^(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)*|[a-z][a-zA-Z0-9]*)$/;

/** @type {import("stylelint").Config} */
export default {
  extends: ["stylelint-config-standard"],
  ignoreFiles: ["client/dist/**", "storybook-static/**", "coverage/**"],
  plugins: ["stylelint-declaration-strict-value"],
  rules: {
    "scale-unlimited/declaration-strict-value": [
      [
        "/color$/",
        "fill",
        "stroke",
        "background",
        "font-size",
        "font-family",
        "border-radius",
        "z-index",
      ],
      {
        ignoreValues: {
          "": ["transparent", "inherit", "currentcolor", "none", "0"],
          "z-index": ["transparent", "inherit", "currentcolor", "none", "0", "auto"],
          "border-radius": ["transparent", "inherit", "currentcolor", "none", "0", "50%", "999px"],
        },
      },
    ],
    // strict-value は関数を通すので、関数で書いた生の色と、対象外のプロパティ (box-shadow 等) の中の色は、次の 3 つで別に締め出す。
    "function-disallowed-list": [
      ["rgb", "rgba", "hsl", "hsla", "oklch", "oklab", "lab", "lch", "hwb", "color"],
    ],
    "color-no-hex": true,
    "color-named": "never",
    "selector-pseudo-class-no-unknown": [true, { ignorePseudoClasses: ["global", "local"] }],
    "property-no-unknown": [true, { ignoreProperties: ["composes"] }],
    "media-feature-name-disallowed-list": ["width", "min-width", "max-width"],
    "no-descending-specificity": null,
  },
  overrides: [
    {
      // トークンの定義元なので、値を直接書く。
      files: ["client/assets/styles/palette.css"],
      rules: {
        "scale-unlimited/declaration-strict-value": null,
        "function-disallowed-list": null,
        "color-no-hex": null,
        "color-named": null,
      },
    },
    {
      // 古い部品の一覧。部品を作り直す PR で、一覧から外す。
      files: [
        "client/assets/styles/layout.css",
        "client/components/atoms/Button.module.css",
        "client/components/atoms/ChannelBadge.module.css",
        "client/components/atoms/GenreTag.module.css",
        "client/components/atoms/IconButton.module.css",
        "client/components/atoms/Kbd.module.css",
        "client/components/atoms/Modal.module.css",
        "client/components/atoms/ProgramMarks.module.css",
        "client/components/atoms/RecordingStatusBadge.module.css",
        "client/components/atoms/ToggleSwitch.module.css",
        "client/components/molecules/Empty.module.css",
        "client/components/molecules/Loading.module.css",
        "client/components/molecules/Program/ChannelTypeTabList.module.css",
        "client/components/molecules/Program/DatePicker.module.css",
        "client/components/molecules/Program/Item.module.css",
        "client/components/molecules/Program/SearchTrigger.module.css",
        "client/components/molecules/Toast.module.css",
        "client/components/molecules/Watch/ChannelRow.module.css",
        "client/components/molecules/Watch/Comment.module.css",
        "client/components/organisms/KeywordRules/RuleCard.module.css",
        "client/components/organisms/KeywordRules/RuleFormModal.module.css",
        "client/components/organisms/LiveComment/DefaultsButton.module.css",
        "client/components/organisms/LiveComment/MappingCard.module.css",
        "client/components/organisms/LiveComment/MappingFormModal.module.css",
        "client/components/organisms/Notification/DiscordCard.module.css",
        "client/components/organisms/Notification/EventToggles.module.css",
        "client/components/organisms/Notification/SaveBar.module.css",
        "client/components/organisms/PageHeader.module.css",
        "client/components/organisms/Program/Modal/Detail.module.css",
        "client/components/organisms/Program/SearchModal.module.css",
        "client/components/organisms/Program/Table.module.css",
        "client/components/organisms/Watch/CommentFeed.module.css",
        "client/components/organisms/Watch/InfoTab.module.css",
        "client/components/organisms/Watch/LiveCommentTab.module.css",
        "client/components/organisms/Watch/Player.module.css",
        "client/components/organisms/Watch/TabPanel.module.css",
        "client/components/templates/KeywordRules.module.css",
        "client/components/templates/LiveCommentSettings.module.css",
        "client/components/templates/Notification.module.css",
        "client/components/templates/Settings.module.css",
        "client/components/templates/Watch.module.css",
      ],
      rules: {
        "scale-unlimited/declaration-strict-value": null,
        "function-disallowed-list": null,
        "color-no-hex": null,
        "color-named": null,
      },
    },
    {
      files: ["**/*.module.css"],
      rules: {
        "selector-class-pattern": [
          camelOrKebab,
          { message: (name) => `Expected class selector "${name}" to be kebab-case or camelCase` },
        ],
        "keyframes-name-pattern": [
          camelOrKebab,
          { message: (name) => `Expected keyframes name "${name}" to be kebab-case or camelCase` },
        ],
      },
    },
  ],
};
