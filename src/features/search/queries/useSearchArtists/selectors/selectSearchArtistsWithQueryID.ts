import { selectSearchArtists } from 'features/search/queries/useSearchArtists/selectors/selectSearchArtists'
import { FetchSearchArtistsResponse } from 'features/search/queries/useSearchArtists/types'

export const selectSearchArtistsWithQueryID = (data: FetchSearchArtistsResponse) => ({
  artists: selectSearchArtists(data),
  queryID: data?.artistsResponse.queryID,
})
