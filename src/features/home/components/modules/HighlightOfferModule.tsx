import React, { memo, useEffect } from 'react'
import styled from 'styled-components/native'

import { useHighlightOffer } from 'features/home/api/useHighlightOffer'
import { AccessibleTitle } from 'features/home/components/AccessibleTitle'
import { getLocalizationCompliance } from 'features/home/components/modules/business/helpers/getLocalizationCompliance'
import { HighlightOfferModule as HighlightOfferModuleType } from 'features/home/types'
import { Referrals } from 'features/navigation/navigators/RootNavigator/types'
import { analytics } from 'libs/analytics/provider'
import { ContentTypes } from 'libs/contentful/types'
import { useUserLocation } from 'libs/locationV2/location.store'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'

import { MarketingBlockExclusivity } from './marketing/MarketingBlockExclusivity'

type HighlightOfferModuleProps = HighlightOfferModuleType & {
  index: number
  homeEntryId: string | undefined
  trackingOrigin?: Referrals
}

const UnmemoizedHighlightOfferModule = (props: HighlightOfferModuleProps) => {
  const {
    id,
    offerId,
    offerEan,
    offerTag,
    isGeolocated,
    aroundRadius,
    index,
    homeEntryId,
    displayBookingAllowedDatetime,
    localizationArea,
    trackingOrigin = 'home',
  } = props

  const highlightOffer = useHighlightOffer({
    id,
    offerId,
    offerEan,
    offerTag,
    isGeolocated,
    aroundRadius,
  })
  const position = useUserLocation()

  useEffect(function logModuleDisplayedOnHomepage() {
    if (trackingOrigin === 'home') {
      void analytics.logModuleDisplayedOnHomepage({
        moduleId: id,
        moduleType: ContentTypes.HIGHLIGHT_OFFER,
        index,
        homeEntryId,
        offers: offerId ? [offerId] : undefined,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!highlightOffer) return null

  const isLocalizationCompliant = getLocalizationCompliance(localizationArea, position)

  if (!isLocalizationCompliant) return null

  return (
    <StyledViewGap gap={5}>
      <AccessibleTitle title={props.highlightTitle} />
      <MarketingBlockExclusivity
        offer={highlightOffer}
        homeEntryId={homeEntryId}
        backgroundImageUrl={props.image}
        moduleId={props.id}
        shouldDisplayBookingAllowedDatetime={displayBookingAllowedDatetime}
        trackingOrigin={trackingOrigin}
      />
    </StyledViewGap>
  )
}

export const HighlightOfferModule = memo(UnmemoizedHighlightOfferModule)

const StyledViewGap = styled(ViewGap)(({ theme }) => ({
  paddingBottom: theme.home.spaceBetweenModules,
}))
