import { InfiniteData } from '@tanstack/react-query'

import { FetchSearchOffersResponse } from 'features/search/queries/useSearchOffersQuery/types'

import { selectSearchOffersNbHits } from './selectSearchOffersNbHits'

const makePage = (nbHits: number): FetchSearchOffersResponse => ({
  offersResponse: {
    hits: [],
    nbHits,
    userData: null,
    nbPages: 1,
    page: 0,
  },
  duplicatedOffersResponse: {
    hits: [],
    nbHits: 0,
  },
})

const makeData = (pages: FetchSearchOffersResponse[]): InfiniteData<FetchSearchOffersResponse> => ({
  pages,
  pageParams: [],
})

describe('selectSearchOffersNbHits', () => {
  it('should return nbHits from the first page', () => {
    const data = makeData([makePage(42)])

    expect(selectSearchOffersNbHits(data)).toBe(42)
  })

  it('should ignore nbHits from the following pages', () => {
    const data = makeData([makePage(10), makePage(99)])

    expect(selectSearchOffersNbHits(data)).toBe(10)
  })

  it('should return 0 when there is no page', () => {
    const data = makeData([])

    expect(selectSearchOffersNbHits(data)).toBe(0)
  })
})
