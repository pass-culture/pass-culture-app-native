import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { mergeConfig, type PluginOption } from 'vite'
import { defineConfig } from 'vitest/config'

import viteConfig from './vite.config'

// Same plugins as the ones removed in `.storybook/main.ts` `viteFinal`
const EXCLUDED_PLUGINS = ['vite:html', 'sentry-noop-plugin']

const isExcludedPlugin = (plugin: PluginOption): boolean =>
  Array.isArray(plugin)
    ? plugin.some(isExcludedPlugin)
    : !!plugin && 'name' in plugin && EXCLUDED_PLUGINS.includes(plugin.name)

const withoutExcludedPlugins = (plugins: PluginOption[] = []): PluginOption[] =>
  plugins.filter((plugin) => !isExcludedPlugin(plugin))

// Runs every story (render, `play` function and a11y checks) in Chromium with @storybook/addon-vitest.
// Used by `yarn test:storybook` and the storybook testing widget, it does not interfere with Jest.
// More info at: https://storybook.js.org/docs/writing-tests/integrations/vitest-addon
export default defineConfig((configEnv) => {
  // Use the same env as `yarn storybook` (`.env.testing`) instead of Vitest's `test` mode
  const appConfig = viteConfig({ ...configEnv, mode: 'development' })

  return mergeConfig(
    {
      ...appConfig,
      plugins: withoutExcludedPlugins(appConfig.plugins),
      // No API proxy: stories must not depend on the real backend
      server: { ...appConfig.server, proxy: undefined, open: false },
    },
    defineConfig({
      plugins: [storybookTest({ configDir: '.storybook' })],
      test: {
        name: 'storybook',
        testTimeout: 30_000,
        browser: {
          enabled: true,
          headless: true,
          provider: playwright(),
          instances: [{ browser: 'chromium' }],
        },
      },
    })
  )
})
