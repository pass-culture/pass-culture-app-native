import React, { Suspense } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { WebView } from 'react-native-webview'
import styled from 'styled-components/native'

import { PageNotFound } from 'features/navigation/pages/PageNotFound'
import { env } from 'libs/environment/env'
import { useGetHeaderHeight } from 'shared/header/useGetHeaderHeight'
import { PageHeaderWithoutPlaceholder } from 'ui/components/headers/PageHeaderWithoutPlaceholder'
import { LoadingPage } from 'ui/pages/LoadingPage'

const Placeholder = styled.View<{ height: number }>(({ height }) => ({
  height,
}))

export const SpecialEventFAQWebview = () => {
  const headerHeight = useGetHeaderHeight()

  return (
    <ErrorBoundary fallback={<PageNotFound />}>
      <Suspense fallback={<LoadingPage />}>
        <React.Fragment>
          <PageHeaderWithoutPlaceholder title="FAQ Pass Culture" />
          <Placeholder height={headerHeight} />
          <WebView
            source={{ uri: env.FAQ_LINK_SPECIAL_EVENT }}
            testID="special-event-faq-webview"
          />
        </React.Fragment>
      </Suspense>
    </ErrorBoundary>
  )
}
