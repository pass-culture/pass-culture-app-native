import { useNavigation } from '@react-navigation/native'
import React, { FunctionComponent } from 'react'
import styled, { useTheme } from 'styled-components/native'

import { BookingResponse } from 'api/gen'
import { getDisplayedCinemaScreeningFeatures } from 'features/bookings/helpers/getDisplayedCinemaScreeningFeatures'
import { TicketCinemaScreening } from 'features/bookings/helpers/getTicketCinemaScreening'
import { BookingDetailsResponse } from 'features/bookings/queries/selectors/selectBookingDetails'
import { UseNavigationType } from 'features/navigation/navigators/RootNavigator/types'
import { analytics } from 'libs/analytics/provider'
import { Button } from 'ui/designSystem/Button/Button'
import { Tag } from 'ui/designSystem/Tag/Tag'
import { TagVariant } from 'ui/designSystem/Tag/types'
import { PlainMore } from 'ui/svg/icons/PlainMore'

type Props = {
  cinemaScreening: TicketCinemaScreening
  booking: BookingResponse | BookingDetailsResponse
}

export const CinemaScreeningFeatures: FunctionComponent<Props> = ({ cinemaScreening, booking }) => {
  const { navigate } = useNavigation<UseNavigationType>()
  const { designSystem } = useTheme()
  const { specialEvent, mediaTags, displayedAccessibility } = getDisplayedCinemaScreeningFeatures(
    cinemaScreening.features
  )
  const hasTags = !!specialEvent || mediaTags.length > 0

  const handlePressDetails = () => {
    void analytics.logConsultDetails({
      featureName: 'SpecialMovieScreening',
      origin: 'booking',
      bookingId: booking.id,
      stockId: booking.stock.id,
      offerId: booking.stock.offer.id,
    })
    navigate('CinemaScreeningDetailsModal', { id: booking.id })
  }

  return (
    <Container>
      {hasTags ? (
        <Features>
          {specialEvent ? (
            <Tag label={specialEvent} variant={TagVariant.HIGHLIGHT} isMultiline />
          ) : null}
          {mediaTags.map((label, index) => (
            <Tag label={label} key={`${label}-${index}`} isMultiline />
          ))}
        </Features>
      ) : null}
      {displayedAccessibility.length > 0 ? (
        <AccessibilityIcons>
          {displayedAccessibility.map(({ key, Icon, label }) => (
            <Icon
              key={key}
              testID={`booking-cinema-screening-${key}-accessibility`}
              accessibilityLabel={label}
              size={18}
              color={designSystem.color.icon.brandPrimary}
            />
          ))}
        </AccessibilityIcons>
      ) : null}
      {cinemaScreening.hasDetails ? (
        <Button
          wording="Informations sur la séance"
          icon={PlainMore}
          variant="tertiary"
          color="neutral"
          size="small"
          onPress={handlePressDetails}
        />
      ) : null}
    </Container>
  )
}

const Container = styled.View(({ theme }) => ({
  alignItems: 'flex-start',
  gap: theme.designSystem.size.spacing.s,
}))

const Features = styled.View(({ theme }) => ({
  width: '100%',
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.designSystem.size.spacing.xs,
}))

const AccessibilityIcons = styled.View(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.designSystem.size.spacing.s,
}))
