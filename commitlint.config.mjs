// Conventional Commits with the scopes of this repo. Enforced by .husky/commit-msg.
// Add a scope here (in the same PR) when a new feature area appears.
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        // app shell and platform
        "shell",
        "auth",
        "case-context",
        "transport",
        "mocks",
        "i18n",
        // features (src/features/*)
        "search",
        "entity",
        "graph",
        "map",
        "timeline",
        "cases",
        "audit",
        "admin",
        // design system
        "ui",
        "theme",
        // repo
        "deps",
        "build",
        "ci",
        "test",
        "e2e",
        "docs",
        "release",
      ],
    ],
    "scope-empty": [1, "never"],
    "header-max-length": [2, "always", 100],
    "subject-case": [2, "never", ["start-case", "pascal-case", "upper-case"]],
  },
};
