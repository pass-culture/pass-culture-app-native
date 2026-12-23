import React, { FC } from 'react'
import { View } from 'react-native'
import styled from 'styled-components/native'

import { AccessibilityData } from 'api/gen'
import { analytics } from 'libs/analytics/provider'
import { getDetailedAccessibilityInfo } from 'shared/accessibility/helpers/getDetailedAccessibilityInfo'
import { AccessibilityFrame } from 'ui/components/accessibility/AccessibilityFrame'
import { Accordion } from 'ui/components/Accordion'
import { Separator } from 'ui/components/Separator'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Banner } from 'ui/designSystem/Banner/Banner'
import { Typo } from 'ui/theme'

type Props = {
  url: string
  accessibilities?: AccessibilityData | null
  acceslibreId?: string | null
}

export const DetailedAccessibilityInfo: FC<Props> = ({ url, accessibilities, acceslibreId }) => {
  const details = getDetailedAccessibilityInfo(accessibilities)

  return (
    <Container>
      <FlexContainer>
        {details?.map((detail, index) => (
          <React.Fragment key={detail.category}>
            <StyledAccordionItem
              accessibilityLabel={`${detail.category}: ${detail.isAccessible ? 'Accessible' : 'Non accessible'}`}
              title={detail.category}
              titleComponent={Typo.BodyAccentXs}
              headingLevel="h3"
              onOpen={() => analytics.logHasOpenedAccessibilityAccordion(detail.category)}
              leftComponent={
                <AccessibilityFrame Icon={detail.icon} isAccessible={!!detail.isAccessible} />
              }>
              <ViewGap gap={3}>
                {Object.entries(detail.description).map(([descriptionTitle, descriptionInfo]) => (
                  <View
                    key={descriptionTitle}
                    accessibilityLabel={`${descriptionTitle}: ${descriptionInfo}`}>
                    <TextContainer>
                      <Typo.BodyXs accessibilityHidden>{descriptionTitle}</Typo.BodyXs>
                    </TextContainer>
                    {Array.isArray(descriptionInfo) ? (
                      descriptionInfo.map((info) => (
                        <Typo.Body key={info} accessibilityHidden>
                          {info}
                        </Typo.Body>
                      ))
                    ) : (
                      <Typo.Body accessibilityHidden>{descriptionInfo}</Typo.Body>
                    )}
                  </View>
                ))}
              </ViewGap>
            </StyledAccordionItem>
            {index === details.length - 1 ? null : (
              <Separator.Horizontal testID="horizontal-separator" />
            )}
          </React.Fragment>
        ))}
      </FlexContainer>
      <FlexContainerWithMargin>
        <Banner
          label="Tu peux retrouver des informations supplémentaires sur l’accessibilité de ce lieu sur le site d’acceslibre."
          links={[
            {
              externalNav: { url },
              onBeforeNavigate: () =>
                analytics.logAccessibilityBannerClicked({ acceslibreId, action: 'view_info' }),
              wording: 'Voir plus d’infos sur l’accessibilité du lieu',
            },
          ]}
        />
      </FlexContainerWithMargin>
    </Container>
  )
}

const Container = styled.View(({ theme }) => ({
  ...(theme.isDesktopViewport && {
    display: 'flex',
    flexWrap: 'wrap',
    flexDirection: 'row',
  }),
}))
const TextContainer = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.s,
}))

const FlexContainer = styled.View(({ theme }) => ({
  ...(theme.isDesktopViewport && { flex: 1 }),
}))

const FlexContainerWithMargin = styled(FlexContainer)(({ theme }) => ({
  ...(theme.isDesktopViewport && {
    marginLeft: theme.designSystem.size.spacing['4xl'],
  }),
  paddingTop: theme.designSystem.size.spacing.s,
  marginBottom: theme.designSystem.size.spacing.s,
}))

const StyledAccordionItem = styled(Accordion).attrs(({ theme }) => ({
  titleStyle: {
    paddingVertical: theme.designSystem.size.spacing.l,
    paddingHorizontal: 0,
  },
  bodyStyle: {
    paddingBottom: theme.designSystem.size.spacing.l,
    paddingHorizontal: 0,
  },
}))``
