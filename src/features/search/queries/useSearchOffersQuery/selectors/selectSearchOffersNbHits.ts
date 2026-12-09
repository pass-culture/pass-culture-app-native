import { InfiniteData } from '@tanstack/react-query'

import { FetchSearchOffersResponse } from 'features/search/queries/useSearchOffersQuery/types'
import { getNbHits } from 'features/search/queries/useSearchOffersQuery/utils'

export const selectSearchOffersNbHits = ({ pages }: InfiniteData<FetchSearchOffersResponse>) =>
  getNbHits(pages[0])
