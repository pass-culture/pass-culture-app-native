import AsyncStorage from '@react-native-async-storage/async-storage'
import React, { useCallback, useState } from 'react'
import styled from 'styled-components/native'

import { MOBILE_HEADER_HEIGHT } from 'features/home/components/headers/AnimatedCategoryThematicHomeHeader'
import { DeeplinksGeneratorForm } from 'features/internal/components/DeeplinksGeneratorForm'
import { DeeplinksHistory } from 'features/internal/components/DeeplinksHistory'
import { DeeplinksResult } from 'features/internal/components/DeeplinksResult'
import { useMobileFontScaleToDisplay } from 'shared/accessibility/helpers/zoomHelpers'
import { PageHeaderWithoutPlaceholder } from 'ui/components/headers/PageHeaderWithoutPlaceholder'
import { showErrorSnackBar } from 'ui/designSystem/Snackbar/snackBar.store'
import { Page } from 'ui/pages/Page'
import { getSpacing } from 'ui/theme'

const linksInitialState: Array<string> = []

export const DeeplinksGenerator = () => {
  const [result, setResult] = useState(linksInitialState[0])
  const [links, setLinks] = useState<Array<string>>(linksInitialState)
  const [keepHistory, setKeepHistory] = useState(false)

  const onGenerate = useCallback(
    (generatedDeeplink: string) => {
      async function add() {
        setLinks((previousGeneratedLinks) => [generatedDeeplink, ...previousGeneratedLinks])
        setResult(generatedDeeplink)
        if (keepHistory) {
          try {
            const localHistory = JSON.parse((await AsyncStorage.getItem('mac_history')) ?? '[]')
            await AsyncStorage.setItem(
              'mac_history',
              JSON.stringify([...localHistory, generatedDeeplink])
            )
          } catch (error) {
            if (error instanceof Error)
              showErrorSnackBar(
                `Le lien ${generatedDeeplink} n’a pas été ajouté à l’historique\u00a0: ${error.message}`
              )
          }
        }
      }
      add()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [keepHistory]
  )

  const rehydratedHistory = useCallback((history: string[]) => {
    setLinks(history)
  }, [])

  const Container = useMobileFontScaleToDisplay<React.ComponentType<React.PropsWithChildren>>({
    default: ContainerDefault,
    at200PercentZoom: ContainerZoom,
  })

  return (
    <Page>
      <PageHeaderWithoutPlaceholder
        title="Envie de tout envie de lien&nbsp;?"
        shouldDisplayBackButton
      />
      <Container>
        <Row>
          <Left>
            <DeeplinksGeneratorForm onCreate={onGenerate} />
          </Left>
          <Right>
            <DeeplinksResult result={result} />
            <Divider />
            <DeeplinksHistory
              history={links}
              keepHistory={keepHistory}
              setKeepHistory={setKeepHistory}
              rehydrateHistory={rehydratedHistory}
            />
          </Right>
        </Row>
      </Container>
    </Page>
  )
}

const Divider = styled.View(({ theme }) => ({
  height: theme.designSystem.size.spacing.s,
  backgroundColor: theme.designSystem.color.background.subtle,
}))

const Row = styled.View(({ theme }) => ({
  flex: 1,
  flexDirection: theme.isMobileViewport ? 'column' : 'row',
}))

const Left = styled.View({
  flex: 1,
})

const Right = styled.View({
  flex: 1,
})

const ContainerDefault = styled.View(({ theme }) => ({
  flex: 1,
  marginTop: theme.designSystem.size.spacing.xl,
  paddingTop: theme.designSystem.size.spacing.xl,
  paddingBottom: theme.designSystem.size.spacing.l,
}))
const ContainerZoom = styled.ScrollView(({ theme }) => ({
  flex: 1,
  marginTop: getSpacing(MOBILE_HEADER_HEIGHT),
  paddingTop: theme.designSystem.size.spacing.xl,
  paddingBottom: theme.designSystem.size.spacing.l,
}))
