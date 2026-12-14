// CSS Modules は TS 側の `styles.foo` と揃えるため camelCase も許す。
const camelOrKebab = /^(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)*|[a-z][a-zA-Z0-9]*)$/;

/** @type {import("stylelint").Config} */
export default {
  extends: ["stylelint-config-standard"],
  ignoreFiles: [
    "client/dist/**",
    "storybook-static/**",
    "coverage/**",
    "client/assets/styles/palette.css",
  ],
  rules: {
    "selector-pseudo-class-no-unknown": [true, { ignorePseudoClasses: ["global", "local"] }],
    "property-no-unknown": [true, { ignoreProperties: ["composes"] }],
    "media-feature-name-disallowed-list": ["width", "min-width", "max-width"],
    "no-descending-specificity": null,
  },
  overrides: [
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
