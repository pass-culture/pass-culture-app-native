import React from 'react'
import styled from 'styled-components/native'

import { Referrals } from 'features/navigation/navigators/RootNavigator/types'
import { VenueMapBlock } from 'features/venueMap/components/VenueMapBlock/VenueMapBlock'
import { useShouldDisplayVenueMap } from 'features/venueMap/hook/useShouldDisplayVenueMap'

export const VenueMapModule = ({ trackingOrigin = 'home' }: { trackingOrigin?: Referrals }) => {
  const { shouldDisplayVenueMap } = useShouldDisplayVenueMap()

  return shouldDisplayVenueMap ? (
    <Container>
      <VenueMapBlock from={trackingOrigin} />
    </Container>
  ) : null
}

const Container = styled.View(({ theme }) => ({
  marginHorizontal: theme.designSystem.size.spacing.xl,
  paddingBottom: theme.home.spaceBetweenModules,
}))
