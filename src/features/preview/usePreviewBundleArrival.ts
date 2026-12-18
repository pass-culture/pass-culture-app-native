import { useEffect } from 'react'

import { showPreviewBundleArrival } from 'features/preview/showPreviewBundleArrival'
import { useSplashScreenContext } from 'libs/splashscreen/splashscreen'

export const usePreviewBundleArrival = () => {
  const { isSplashScreenHidden } = useSplashScreenContext()

  useEffect(() => {
    if (!isSplashScreenHidden) return
    void showPreviewBundleArrival()
  }, [isSplashScreenHidden])
}
