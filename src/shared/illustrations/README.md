# Illustrations

## Why

The new UI vision illustrations are raster images, not SVG components. They used to be downloaded from Google Cloud Storage buckets, which made screens wait for the network (and stay empty offline).

They are now bundled in the app as WebP files, resized to their largest display size. The `WIP_BUNDLED_ILLUSTRATIONS` feature flag switches between the two sources:

- flag active: the app displays the bundled WebP file;
- flag inactive: the app downloads the PNG file from the buckets, as before.

The buckets stay as they are: released versions of the app still download their illustrations from them.

## How it works

Each illustration has a **name**. Each family of illustrations maps every name to:

- a bundled file, imported from `images/` (`import x from 'shared/illustrations/images/…/x.webp'`), which works with Metro (native) and Vite (web);
- a bucket URL, built by `buildCategoryIllustrationUrl(filename)` as `${env.ILLUSTRATIONS_BASE_URL}/${filename}`.

`IllustrationImage` receives both and displays one of them according to the flag. When the active source is missing (for example a name entered in Contentful that the app does not know), it displays nothing.

Components pass a name, never a file: the Contentful homepage is persisted between sessions, and the id of a bundled file changes from one build to another.

| Family                        | File                                | Folder               | Used by                                                                |
| :---------------------------- | :---------------------------------- | :------------------- | :--------------------------------------------------------------------- |
| Screens (pages and modals)    | `remoteIllustrations.ts`            | `images/screens/`    | `RemoteIllustration`, `GenericInfoPage`, `GenericErrorPage`, modals    |
| Cultural objects (categories) | `categoryButtonIllustrations.ts`    | `images/categories/` | `NewCategoryButton`, `ArtistEditorialModule`, search categories        |
| Cultural themes (Contentful)  | `buildContentfulIllustrationUrl.ts` | `images/themes/`     | Category thematic headers (`illustrationFilename` field in Contentful) |

The volunteer card of the venue page uses a single illustration, stored next to its feature: `src/features/venue/images/volunteer.webp`.

The buckets, one per environment, are public:

| Environment | Bucket                                       |
| :---------- | :------------------------------------------- |
| testing     | `pass-culture-app-jeunes-assets-testing`     |
| staging     | `pass-culture-app-jeunes-assets-staging`     |
| integration | `pass-culture-app-jeunes-assets-integration` |
| production  | `pass-culture-app-jeunes-assets-production`  |

All three families are listed in Storybook under `design system/Illustrations`, in the `Cultural objects`, `Cultural themes` and `Screens` stories. The stories display the bundled files.

## Add an illustration

### 1. Get the file

- Export the illustration as a PNG with a transparent background from the Figma illustrations file. The background color is added by the app.
- Screen illustrations are displayed in a square container: export them with a 1:1 ratio.

### 2. Convert it to WebP

Convert the PNG yourself, with the tool of your choice (for example `cwebp`, or Squoosh), and check the result visually:

- resize it to 3 times its largest display size, never more than the original;
- keep the transparency;
- use a lossy compression of quality 80 for the image and 75 for the transparency. Below 75, the soft shadows of the illustrations turn into hard grey bands.

| Family           | Largest display size                 | Bundled file size |
| :--------------- | :----------------------------------- | :---------------- |
| Screens          | 200 points (`illustration.xl`)       | 600 × 600 pixels  |
| Cultural objects | 200 points (`ArtistEditorialModule`) | 600 × 600 pixels  |
| Cultural themes  | 320 × 213 points (3:2)               | 960 × 640 pixels  |
| Volunteer card   | 225 points high (3:2)                | 1012 × 675 pixels |

For example, with `cwebp`:

```sh
cwebp -q 80 -alpha_q 75 -alpha_filter best -m 6 -sharp_yuv -metadata none -resize 600 0 myNewIllustrationLarge.png -o myNewIllustrationLarge.webp
```

### 3. Name it

Name the file in camelCase, with letters and digits only (for example `ringingBellSmall.webp`). Screen illustrations use a `Small` or `Large` suffix matching their size.

- No `@`: Metro reads `@2x` or `@3x` as a pixel density.
- No accent and no `&`: Android removes them from resource names.
- No two files whose names only differ by case in the same folder: Android lowercases resource names.

### 4. Reference it in the code

**Screen illustration**: add the file to `images/screens/`, then add the name to `RemoteIllustrationName`, the URL to `remoteIllustrationUrls` and the file to `remoteIllustrationSources` in `remoteIllustrations.ts`, keeping the alphabetical order.

```ts
import myNewIllustrationLargeSource from 'shared/illustrations/images/screens/myNewIllustrationLarge.webp'

export type RemoteIllustrationName =
  // ...
  'myNewIllustrationLarge'

export const remoteIllustrationUrls = {
  // ...
  myNewIllustrationLarge: buildCategoryIllustrationUrl('myNewIllustrationLarge.png'),
} as const satisfies Record<RemoteIllustrationName, string>

export const remoteIllustrationSources = {
  // ...
  myNewIllustrationLarge: myNewIllustrationLargeSource,
} as const satisfies Record<RemoteIllustrationName, ImageSourcePropType>
```

Then use its name in a page or a modal:

```tsx
<GenericInfoPage
  remoteIllustration={{
    name: 'myNewIllustrationLarge',
    backgroundColor: 'positive01',
  }}
  // ...
/>
```

- `backgroundColor` is a key of `theme.designSystem.color.illustration` (`positive01`, `negative01`, `pending01`, `information01`...). Take it from the Figma design.
- `size` is `'xl'` (default, 200) or `'s'` (96). Use `RemoteIllustration` directly when the screen does not use `GenericInfoPage` or `GenericErrorPage`.

**Cultural object (category)**: add the file to `images/categories/`, then the name to `categoryButtonIllustrationNames`, the URL to `categoryButtonIllustrationUrls` and the file to `categoryButtonIllustrationSources`. To link it to a search category, update `categoryIllustrationNames` in `src/features/search/constants/categoryIllustrationNames.ts`.

**Cultural theme (Contentful)**: add the file to `images/themes/`, then the name without extension to `contentfulIllustrationNames` and the file to `contentfulIllustrationSources`. The `illustrationFilename` value entered in Contentful must match the name exactly.

A missing entry in one of these tables is a TypeScript error, and `illustrationSources.native.test.ts` checks that every name has a bundled file.

### 5. Upload the PNG to the 4 buckets

As long as the `WIP_BUNDLED_ILLUSTRATIONS` flag exists, the app can still download the illustration:

- In the Google Cloud console, open each of the 4 buckets above and drag and drop the PNG file at the root.
- Use exactly the same filename in the 4 buckets. URLs are case sensitive.

### 6. Check

- Open the matching story in Storybook: the new illustration must be displayed, sharp.
- Run the tests of the screens you changed. Add an assertion on the illustration when the screen displays it conditionally.

## Cultural themes entered in Contentful

The `illustrationFilename` field of a thematic header is not checked by Contentful. With bundled illustrations, the app only displays a name of `contentfulIllustrationNames`: an unknown value displays the header without illustration. A new cultural theme therefore needs a new version of the app in the stores.

## Replace or remove an illustration

- Bundled file: replace or remove the file and its entries in the code. Each version of the app keeps its own files.
- Buckets: do not delete or rename a file in the `production` bucket while a released app version still uses it: older versions keep requesting the old URL.
- Images downloaded from the buckets are cached by the app (`FastImage`) and by the browser. To change the visual of an illustration in the buckets, prefer a new filename over overwriting the existing file.

## Rename an illustration in the buckets

Some older files have a `@3x` suffix in the buckets (`book@3x.png`, referenced in the code as `book%403x.png` because `@` is URL-encoded). Their bundled files have no suffix (`book.webp`). To rename a bucket file, copy it instead of moving it:

1. In each of the 4 buckets, add a copy under the new name (for example `book.png`) and keep the old file. The GCP console "Rename" action copies then deletes, so use "Copy" or upload the file again.
2. In the code, replace the old filename with the new one (`'book%403x.png'` → `'book.png'`) and update the tests that assert on the URL.
3. After the release, new versions request the new file while older native versions keep requesting the old one. The web app is always up to date, so it only uses the new file.
4. Delete the old file from the buckets only once no supported version uses it anymore, that is when the minimal version required by the force update uses the new name. Until then, keeping both files costs almost nothing.

The names `validStampMosaïcLarge` (accent) and `workedInPrgressSignSculptureLarge` (typo) are kept in the code to match the buckets. The bundled file of the first one is `validStampMosaicLarge.webp`.

## Mistakes to avoid

- A bundled file name with `@`, an accent or `&`: see [Name it](#3-name-it).
- A bundled file that was not resized: it makes the app heavier for nothing.
- Uploading the PNG in only some buckets: the illustration then works in one environment and not in another.
- A filename that differs between the code and the bucket (case, extension, `@3x` suffix).

## Error handling

A missing file does not crash the app, but the result depends on the family:

- Screens: `RemoteIllustration` displays the `ErrorServer` SVG instead.
- Cultural objects and cultural themes: the category button or the thematic header is displayed without illustration.

## Activate the feature flag

When `WIP_BUNDLED_ILLUSTRATIONS` is activated on staging, remove the `test.fixme` of `e2e/web/tests/illustrations/bundledIllustrations.spec.ts`: it checks that a screen illustration is displayed while the buckets are blocked. It also needs `WIP_NEW_VISION_UI` active on staging.

The Maestro flow `.maestro/tests/deeplink/OpenPageNotFoundWithIllustration.yml` does not wait for staging: it forces both feature flags with launch arguments.

## Remove the feature flag

Once `WIP_BUNDLED_ILLUSTRATIONS` is active in production and the bucket metrics confirm it:

1. Make `IllustrationImage` display the bundled file only, with `Image`, and remove its `url` prop.
2. Remove `remoteIllustrationUrls`, `categoryButtonIllustrationUrls`, `buildContentfulIllustrationUrl`, `buildCategoryIllustrationUrl`, the `imageUrl` field of `CategoryThematicHeader` and `ILLUSTRATIONS_BASE_URL`.
3. Remove `wipBundledIllustrations` from the `FEATURE_FLAGS` of the Maestro flow `OpenPageNotFoundWithIllustration.yml`.
4. Remove the bucket steps from this documentation. Keep the buckets themselves for older versions.
