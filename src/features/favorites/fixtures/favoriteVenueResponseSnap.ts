import { FavoriteVenueDataResponse, FavoriteVenueResponse } from 'api/gen'
import { venueDataTest } from 'features/venue/fixtures/venueDataTest'

export const venueFavoriteResponseSnap: FavoriteVenueDataResponse = {
  address: {
    street: '1 boulevard Poissonnière',
    postalCode: '75000',
    city: 'Paris',
  },
  id: venueDataTest.id,
  image: 'image1',
  isOpenToPublic: venueDataTest.isOpenToPublic,
  name: venueDataTest.name,
}

export const favoriteVenueResponseSnap: FavoriteVenueResponse = {
  id: 480,
  venue: venueFavoriteResponseSnap,
}
