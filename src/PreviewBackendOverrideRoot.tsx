import React, { useEffect, useState } from 'react'

import { env } from 'libs/environment/env'
import { applyPreviewBackendOverride } from 'libs/environment/previewBackendOverride/applyPreviewBackendOverride'

const loadAppComponent = () => {
  // App must load after the preview backend override, otherwise module-level env captures keep the build values.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('./App').App
}

export const PreviewBackendOverrideRoot = (props: Record<string, unknown>) => {
  const isPreviewBuild = env.ENV === 'preview'
  const [AppComponent, setAppComponent] = useState<React.ComponentType<
    Record<string, unknown>
  > | null>(() => (isPreviewBuild ? null : loadAppComponent()))

  useEffect(
    function loadAppAfterPreviewBackendOverride() {
      if (!isPreviewBuild) return

      let isMounted = true
      void applyPreviewBackendOverride()
        .catch(() => undefined)
        .then(() => {
          if (!isMounted) return
          setAppComponent(() => loadAppComponent())
        })

      return () => {
        isMounted = false
      }
    },
    [isPreviewBuild]
  )

  if (!AppComponent) return null
  return <AppComponent {...props} />
}
