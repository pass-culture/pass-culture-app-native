import React from 'react'

import { HomeBodyPlaceholder } from 'features/home/components/HomeBodyPlaceholder'
import {
  BookingHitPlaceholder,
  FavoriteArtistHitPlaceholder,
  FavoriteOfferHitPlaceholder,
  FavoriteVenueHitPlaceholder,
  HitPlaceholder,
  NumberOfBookingsPlaceholder,
  NumberOfResultsPlaceholder,
} from 'ui/components/placeholders/Placeholders'
import { VariantsTemplate } from 'ui/storybook/VariantsTemplate'

export default {
  title: 'ui/Placeholders',
}

export const Template = {
  name: 'Placeholders',
  render: () => (
    <React.Fragment>
      <VariantsTemplate variants={[{ label: 'HitPlaceholder' }]} Component={HitPlaceholder} />
      <VariantsTemplate
        variants={[{ label: 'FavoriteOfferHitPlaceholder' }]}
        Component={FavoriteOfferHitPlaceholder}
      />
      <VariantsTemplate
        variants={[{ label: 'FavoriteVenueHitPlaceholder' }]}
        Component={FavoriteVenueHitPlaceholder}
      />
      <VariantsTemplate
        variants={[{ label: 'FavoriteArtistHitPlaceholder' }]}
        Component={FavoriteArtistHitPlaceholder}
      />
      <VariantsTemplate
        variants={[{ label: 'BookingHitPlaceholder' }]}
        Component={BookingHitPlaceholder}
      />
      <VariantsTemplate
        variants={[{ label: 'NumberOfResultsPlaceholder' }]}
        Component={NumberOfResultsPlaceholder}
      />
      <VariantsTemplate
        variants={[{ label: 'NumberOfBookingsPlaceholder' }]}
        Component={NumberOfBookingsPlaceholder}
      />
      <VariantsTemplate
        variants={[{ label: 'HomeBodyPlaceholder' }]}
        Component={HomeBodyPlaceholder}
      />
    </React.Fragment>
  ),
}
