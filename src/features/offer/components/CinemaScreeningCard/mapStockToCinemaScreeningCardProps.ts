import { StockResponse } from 'api/gen'
import { formatHour } from 'features/bookOffer/helpers/utils'
import {
  MovieScreeningBookingData,
  MovieScreeningUserData,
} from 'features/offer/components/MovieScreeningCalendar/types'
import { analytics } from 'libs/analytics/provider'
import { formatCurrencyFromCents } from 'shared/currency/formatCurrencyFromCents'
import { Currency } from 'shared/currency/useGetCurrencyToDisplay'
import { SpecialEventTrackingOrigin } from 'shared/types'

import { getCinemaScreeningCardDisabledReason } from './getCinemaScreeningCardDisabledReason'
import { getCinemaScreeningFeaturesProps } from './getCinemaScreeningFeaturesProps'
import { CinemaScreeningCardProps } from './types'

type Props = {
  screening: StockResponse
  offerVenueId: number
  onSelectScreening: (bookingData: MovieScreeningBookingData) => void
  currency: Currency
  euroToPacificFrancRate: number
  onPressOfferCTA?: VoidFunction
  movieScreeningUserData?: MovieScreeningUserData
  isExternalBookingsDisabled?: boolean
  offerId: number
  origin: SpecialEventTrackingOrigin
}

export const mapStockToCinemaScreeningCardProps = ({
  screening,
  offerVenueId,
  onSelectScreening,
  currency,
  euroToPacificFrancRate,
  onPressOfferCTA,
  movieScreeningUserData,
  isExternalBookingsDisabled,
  offerId,
  origin,
}: Props): CinemaScreeningCardProps | undefined => {
  if (!screening.beginningDatetime) {
    return undefined
  }

  const disabledReason = getCinemaScreeningCardDisabledReason({
    screening,
    movieScreeningUserData,
    isExternalBookingsDisabled,
  })
  const hasBookedRelatedOffer = Boolean(
    movieScreeningUserData?.hasBookedOffer &&
    offerVenueId === movieScreeningUserData.bookings?.stock.offer.venue.id
  )
  const isDisabled = !!disabledReason || hasBookedRelatedOffer
  const beginningDate = new Date(screening.beginningDatetime)

  const onPress = () => {
    if (isDisabled) return

    onSelectScreening({
      date: beginningDate,
      hour: beginningDate.getHours(),
      stockId: screening.id,
    })
    void analytics.logConsultStock({
      offerId: offerId,
      stockId: screening.id,
      origin,
    })

    onPressOfferCTA?.()
  }

  return {
    onPress,
    time: formatHour(screening.beginningDatetime).replace(':', 'h'),
    price: formatCurrencyFromCents(screening.price, currency, euroToPacificFrancRate),
    isDisabled,
    disabledReason,
    ...(screening.screeningFeatures
      ? getCinemaScreeningFeaturesProps(screening.screeningFeatures)
      : { languages: [] }),
  }
}
