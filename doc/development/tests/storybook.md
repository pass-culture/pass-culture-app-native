## Storybook

Access to the [storybook](https://master--61fd537ecf081f003a135235.chromatic.com/).

### Installation

To run the **storybook** on your browser (testing environment), simply run:

- `yarn storybook`

### Addons

- [addon-a11y](https://storybook.js.org/addons/@storybook/addon-a11y): Test component compliance with web accessibility standards - Works fine on Firefox only 🦊
- [Visual Tests addon](https://www.chromatic.com/docs/visual-tests-addon/) (`@chromatic-com/storybook`): Run Chromatic visual tests from your local storybook, before pushing

### Visual tests

Visual regressions are caught by [Chromatic](https://www.chromatic.com/docs/) on every PR and on `master` (`.github/workflows/ci_sub_chromatic.yml`). You can also run them locally, from the storybook:

1. Run `yarn storybook` and open the **Visual Tests** panel
2. Sign in with your Chromatic account (the project is set in `chromatic.config.json`)
3. Click the ▶️ button at the top of the sidebar: a local build is uploaded to Chromatic and compared to the baselines of your branch
4. Review the changed stories (in yellow) in the panel, then accept or deny them

Accepted changes become the new baselines of your branch on Chromatic. Local builds don't replace the CI: the PR still needs its Chromatic build to pass. Docs pages are not snapshotted in local builds.

### Tests

[@storybook/addon-vitest](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon) turns every story into a [Vitest](https://vitest.dev) test, run in a headless Chromium (Vitest browser mode with Playwright). A test fails, and so does the CI, if:

- the story throws while rendering, or its `play` function fails
- `@storybook/addon-a11y` finds an accessibility violation (`a11y.test: 'error'` in `.storybook/preview.tsx`, checks are run by [axe-core](https://github.com/dequelabs/axe-core))

To run them locally (no need to start the storybook):

- `yarn test:storybook`

The configuration lives in `vitest.config.ts`: it reuses `vite.config.js` (aliases, env, defines) and only runs the stories, unit tests stay on Jest. If Chromium is missing, install it with `npx playwright install chromium`.

You can also run the tests from the storybook UI (testing widget at the bottom of the sidebar), or run a single file with `yarn test:storybook src/ui/components/Tooltip.stories.tsx`.

No rule is disabled globally. When a story fails, fix the component. Only for a false positive, disable the rule in the story itself, with a comment explaining why, using the `a11y.options.rules` object:

```ts
parameters: {
  a11y: {
    // Explain why this violation is a false positive
    options: { rules: { 'duplicate-id': { enabled: false } } },
  },
}
```

Use `a11y: { test: 'off' }` to skip the check entirely.
