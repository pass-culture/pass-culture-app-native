import { defineConfig, loadEnv, transformWithOxc } from 'vite'
import { createHtmlPlugin } from 'vite-plugin-html'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import { whiteListEnv } from './whiteListEnv'
import { execFileSync } from 'child_process'
import { analyzer } from 'vite-bundle-analyzer'
import { fontPreloads } from '@pass-culture/design-system/lib/global/font-preloads'

// Avoid tsc errors, will be corrected after upgrading typescript to 5.6
const react = require('@vitejs/plugin-react').default

const defaultExtensions = ['.js', '.ts', '.mjs', '.mts', '.jsx', '.tsx']
const allExtensions = [...defaultExtensions.map((ext) => `.web${ext}`), ...defaultExtensions, '.json']

const libsThatHaveJSFilesContainingJSX = [
  'node_modules/react-native-animatable',
  'node_modules/react-native-qrcode-svg',
  'node_modules/@ptomasroos/react-native-multi-slider',
  'node_modules/react-native-calendars',
  'node_modules/react-native-swipe-gestures',
  'node_modules/@react-native/assets-registry',
  'node_modules/react-native-reanimated',
]

const packageJson = require('./package.json')

const getGitInfo = (args) => {
  try {
    return execFileSync('git', args).toString().trim()
  } catch {
    return 'unknown'
  }
}

const commitHash = getGitInfo(['rev-parse', '--short', 'HEAD'])

// Inject the design system font files in the index.html preloads, so that they are downloaded
// in parallel with the JS bundle instead of when the first text is rendered
const preloadDesignSystemFonts = () => {
  let base = '/'
  return {
    apply: 'build', // No bundle in dev mode, so no font file URL to preload
    name: 'preload-design-system-fonts',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      // Run after the bundle is generated, to know the hashed URLs of the font files
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle
        if (!bundle) return html
        // Match the emitted asset by its original file name: a prefix match on the
        // hashed file name would also match the italic variant of the font
        const getFontUrl = (fontFile) => {
          const asset = Object.values(bundle).find(
            (output) => output.type === 'asset' && output.names.includes(fontFile)
          )
          if (!asset) {
            throw new Error(`Design system font file ${fontFile} was not found in the bundle`)
          }
          return `${base}${asset.fileName}`
        }
        // No placeholder comment in index.html: vite-plugin-html removes the HTML comments before this hook
        return html.replace('</head>', () => `${fontPreloads(getFontUrl)}</head>`)
      },
    },
  }
}

export default ({ mode }) => {
  const isDevMode = mode === 'development'
  const isProdMode = mode === 'production'
  const env = loadEnv(isDevMode ? 'testing' : mode, process.cwd(), '')
  const authToken = env.SENTRY_AUTH_TOKEN ?? process.env.SENTRY_AUTH_TOKEN // First case is for local dev, second for CI

  const proxyConfig = {
    host: true, // This allows VSCode live share port forwarding
    proxy: {
      '/native': {
        target: env.API_BASE_URL,
        changeOrigin: true,
      },
      '/saml': {
        target: env.API_BASE_URL,
        changeOrigin: true,
      },
    },
  }
  const shouldUploadSourcemaps = process.env.UPLOAD_SOURCEMAPS_TO_SENTRY === 'true' // Set to true in CI

  return defineConfig({
    define: {
      global: 'window',
      'process.env': whiteListEnv(env, commitHash), // Do not expose the global object directly
      __DEV__: env.NODE_ENV !== 'production',
    },
    plugins: [
      react(),
      env.ANALYZE_BUNDLE ? analyzer() : null,
      {
        apply: 'build', // This plugin runs only when building (not serve)
        name: 'treat-js-files-as-jsx',
        async transform(code, id) {
          return libsThatHaveJSFilesContainingJSX.some((lib) => id.includes(lib)) ? transformWithOxc(code, id, {
            lang: 'jsx',
            jsx: { runtime: 'automatic' }
          }) : null
        },
      },
      createHtmlPlugin({
        minify: true,
        entry: '/src/index.tsx',
        template: 'src/index.html',
        inject: {
          data: {
            TITLE: packageJson.author.name,
            DESCRIPTION: packageJson.description,
            VERSION: packageJson.version,
            AUTHOR: packageJson.author.name,
            TWITTER_SITE: packageJson.author.twitter,
            META_NO_INDEX:
              env.ENV !== 'production' ? `<meta name="robots" content="noindex" />` : '',
            PUBLIC_URL: isProdMode ? env.APP_PUBLIC_URL : undefined,
            IOS_APP_STORE_ID: env.IOS_APP_STORE_ID,
            ANDROID_APP_ID: env.ANDROID_APP_ID,
            URL_PREFIX: env.URL_PREFIX,
            APPS_FLYER_WEB_PUBLIC_KEY: env.APPS_FLYER_WEB_PUBLIC_KEY,
            COMMIT_HASH: commitHash,
          },
        },
      }),
      preloadDesignSystemFonts(),
      // Put the Sentry vite plugin after all other plugins as specified in plugin's documentation
      sentryVitePlugin({
        org: 'pass-culture',
        project: 'jeunes',
        disable: !authToken || !shouldUploadSourcemaps,
        authToken,
        release: {
          finalize: env.ENV !== 'testing',
          cleanArtifacts: false,
          name: `${packageJson.version}-web`,
          dist: `${packageJson.build}-web-${commitHash}`,
          deploy: {
            env: isDevMode ? 'development' : env.ENV,
            name: isDevMode ? 'development' : env.ENV,
            url: env.APP_PUBLIC_URL,
          },
        },
      }),
    ],
    resolve: {
      extensions: allExtensions,
      alias: [
        {
          find: /^((api|cheatcodes|features|fixtures|libs|performance|queries|shared|theme|ui|tests|web|store).*)/, // if you change this line, check this doc https://github.com/pass-culture/pass-culture-app-native/blob/5ff5fba596244a759d60f8c9cdb67d56ac86a1a7/doc/development/alias.md
          replacement: '/src/$1',
        },
        // if you add something below, it should also be added to storybook config file in modulesToAlias
        { find: 'react-native', replacement: 'react-native-web' },
        { find: 'react-native-svg', replacement: 'react-native-svg-web' },
        {
          find: 'react-native-email-link',
          replacement: '/src/libs/react-native-email-link',
        },
        { find: 'react-native-linear-gradient', replacement: 'react-native-web-linear-gradient' },
        {
          find: '@d11/react-native-fast-image',
          replacement: '/src/libs/react-native-web-fast-image',
        },
        {
          find: 'react-native-share',
          replacement: '/src/libs/react-native-share',
        },
      ],
    },
    server: { ...proxyConfig, open: true },
    preview: proxyConfig,
    optimizeDeps: {
      entries: ['src/index.tsx'],
      include: ['react-native', 'react-native-web'],
      rolldownOptions: {
        resolve: {
          extensions: allExtensions,
        },
        moduleTypes: {
          '.js': 'jsx',
        },
        transform: {
          jsx: { runtime: 'automatic' },
        },
      },
    },
    build: {
      sourcemap: shouldUploadSourcemaps,
      commonjsOptions: {
        // https://github.com/rollup/plugins/tree/master/packages/commonjs
        // Here go the options to pass on to @rollup/plugin-commonjs:
        transformMixedEsModules: true,
        extensions: allExtensions,
      },
    },
  })
}
