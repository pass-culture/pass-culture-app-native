import { OfferArtist } from 'api/gen'
import { HIDDEN_ARTIST_ROLES } from 'features/artist/constants'

export const getDisplayedArtists = (artists: OfferArtist[]): OfferArtist[] =>
  artists.filter((artist) => !artist.role || !HIDDEN_ARTIST_ROLES.has(artist.role))
