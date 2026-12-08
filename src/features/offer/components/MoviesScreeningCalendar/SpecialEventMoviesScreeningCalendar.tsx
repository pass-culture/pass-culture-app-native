import React, { FunctionComponent } from 'react'

import { MovieCalendarProvider } from 'features/offer/components/MoviesScreeningCalendar/MovieCalendarContext'
import { SpecialEventVenueCalendar } from 'features/offer/components/MoviesScreeningCalendar/SpecialEventVenueCalendar'
import { VenueOffers } from 'features/venue/types'
import { analytics } from 'libs/analytics/provider'
import { getDates } from 'shared/date/getDates'

type Props = {
  venueOffers: VenueOffers
}

export const SpecialEventMoviesScreeningCalendar: FunctionComponent<Props> = ({ venueOffers }) => {
  const offerIds = venueOffers.hits.map((offer) => Number(offer.objectID))

  const next15Dates = getDates(new Date(), 15)
  const onBeforeNavigate = () => {
    void analytics.logConsultDetails({
      featureName: 'SpecialMovieScreening',
      origin: 'venue',
      venueId: venueOffers.hits[0]?.venue.id,
    })
  }

  return (
    <MovieCalendarProvider
      initialDates={next15Dates}
      specialEventBannerTitle="Des séances spéciales sont disponibles dans ce lieu."
      specialEventBannerOnBeforeNavigate={onBeforeNavigate}>
      <SpecialEventVenueCalendar venueOffers={venueOffers} offerIds={offerIds} />
    </MovieCalendarProvider>
  )
}
