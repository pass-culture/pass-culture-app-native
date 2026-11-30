import type { ReadonlyDeep } from 'type-fest'

import { PaginatedResponseFavoriteVenueResponse } from 'api/gen'
import { toMutable } from 'shared/types/toMutable'

export const paginatedVenueFavoritesResponseSnap = toMutable({
  page: 1,
  nbFavorites: 2,
  favorites: [
    {
      id: 480,
      venue: {
        address: {
          street: '1 boulevard Poissonnière',
          postalCode: '75000',
          city: 'Paris',
        },
        id: 5543,
        image: 'image1',
        isOpenToPublic: true,
        name: 'Le Petit Rintintin 1',
      },
    },
    {
      id: 481,
      venue: {
        address: null,
        id: 2,
        image: 'image2',
        isOpenToPublic: false,
        name: 'Lieu 2',
      },
    },
  ],
} as const satisfies ReadonlyDeep<PaginatedResponseFavoriteVenueResponse>)
