import eslintReact from "@eslint-react/eslint-plugin"
import { defineConfig, globalIgnores } from "eslint/config"
import astro from "eslint-plugin-astro"
import jsxA11y from "eslint-plugin-jsx-a11y-x"
import reactHooks from "eslint-plugin-react-hooks"
import tseslint from "typescript-eslint"

export default defineConfig([
  globalIgnores([
    "dist/**",
    ".astro/**",
    ".cloudflare/**",
    // Playwright output (pnpm e2e):
    "test-results/**",
    "playwright-report/**",
    "blob-report/**",
  ]),
  tseslint.configs.recommended,
  astro.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ["**/*.tsx"],
    plugins: { "@eslint-react": eslintReact },
    rules: {
      "@eslint-react/no-missing-key": "error",
      "@eslint-react/no-duplicate-key": "error",
      "@eslint-react/no-direct-mutation-state": "error",
      "@eslint-react/dom-no-unknown-property": "error",
      "@eslint-react/jsx-no-children-prop": "error",
      "@eslint-react/jsx-no-comment-textnodes": "error",
      "@eslint-react/dom-no-dangerously-set-innerhtml-with-children": "error",
      "@eslint-react/dom-no-unsafe-target-blank": "error",
    },
  },
  {
    files: ["**/*.tsx", "**/*.astro"],
    plugins: { "jsx-a11y-x": jsxA11y },
    rules: {
      "jsx-a11y-x/alt-text": "error",
      "jsx-a11y-x/aria-props": "error",
      "jsx-a11y-x/aria-proptypes": "error",
      "jsx-a11y-x/aria-unsupported-elements": "error",
      "jsx-a11y-x/role-has-required-aria-props": "error",
      "jsx-a11y-x/role-supports-aria-props": "error",
    },
  },
])
