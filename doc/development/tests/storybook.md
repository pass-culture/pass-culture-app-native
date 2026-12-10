## Storybook

Access to the [storybook](https://master--61fd537ecf081f003a135235.chromatic.com/).

### Installation

To run the **storybook** on your browser (testing environment), simply run:

- `yarn storybook`

### Addons

- [addon-a11y](https://storybook.js.org/addons/@storybook/addon-a11y): Test component compliance with web accessibility standards - Works fine on Firefox only 🦊

### Tests

[@storybook/test-runner](https://github.com/storybookjs/test-runner) runs every story in a browser and fails the CI if:

- the story throws while rendering, or its `play` function fails
- [axe-core](https://github.com/dequelabs/axe-core) finds an accessibility violation (`a11y.test: 'error'` in `.storybook/preview.tsx`)

To run them locally, start the storybook (`yarn storybook`), then run:

- `yarn test:storybook`

The script is limited to 2 workers: the Vite dev server serves stories module by module and becomes the bottleneck, so more workers only make each story slower until it times out.

To disable a rule for a story or a component, use the axe `options.rules` object (not `config.rules`: arrays are not merged with the global parameters):

```ts
parameters: { a11y: { options: { rules: { 'image-alt': { enabled: false } } } } }
```

Use `a11y: { test: 'off' }` to skip the check entirely.
