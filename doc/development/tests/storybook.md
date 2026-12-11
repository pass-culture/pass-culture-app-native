## Storybook

Access to the [storybook](https://master--61fd537ecf081f003a135235.chromatic.com/).

### Installation

To run the **storybook** on your browser (testing environment), simply run:

- `yarn storybook`

### Addons

- [addon-a11y](https://storybook.js.org/addons/@storybook/addon-a11y): Test component compliance with web accessibility standards - Works fine on Firefox only 🦊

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
