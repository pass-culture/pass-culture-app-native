import { FunctionComponent, useEffect } from 'react'

import { showPreviewBundleArrival } from 'features/preview/showPreviewBundleArrival'
import { useSplashScreenContext } from 'libs/splashscreen/splashscreen'

export const PreviewBundleArrival: FunctionComponent = () => {
  const { isSplashScreenHidden } = useSplashScreenContext()

  useEffect(
    function announceLoadedPreviewBundle() {
      if (!isSplashScreenHidden) return
      void showPreviewBundleArrival()
    },
    [isSplashScreenHidden]
  )

  return null
}
