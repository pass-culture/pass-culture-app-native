import { expect, test } from '../../fixtures'

// TODO(PC-45004): remove test.fixme once WIP_BUNDLED_ILLUSTRATIONS and WIP_NEW_VISION_UI are active on staging
test.fixme('a screen illustration is displayed without the illustrations bucket', async ({
  page,
  notFoundPage,
}) => {
  const bucketRequests: string[] = []
  await page.route('**/pass-culture-app-jeunes-assets-*/**', (route) => {
    bucketRequests.push(route.request().url())
    return route.abort()
  })

  await notFoundPage.goto()
  await expect(notFoundPage.title).toBeVisible()

  await expect(notFoundPage.illustration).toHaveJSProperty('complete', true)
  const naturalWidth = await notFoundPage.illustration.evaluate(
    (image: HTMLImageElement) => image.naturalWidth
  )
  expect(naturalWidth).toBeGreaterThan(0)
  expect(bucketRequests).toEqual([])
})
