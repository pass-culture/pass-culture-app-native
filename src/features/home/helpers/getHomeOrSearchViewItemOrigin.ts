import { asHomeEntryId, asSearchId } from 'libs/analytics/helpers/logViewItem'

export type SearchId = ReturnType<typeof asSearchId>

type HomeOrSearchViewItemOrigin =
  | { origin: 'home'; originId: ReturnType<typeof asHomeEntryId> }
  | { origin: 'search'; originId: SearchId }

export const getHomeOrSearchViewItemOrigin = (
  origin: 'home' | 'search',
  homeEntryId: string | undefined,
  searchId: SearchId | undefined
): HomeOrSearchViewItemOrigin | undefined => {
  if (origin === 'home') {
    return homeEntryId ? { origin, originId: asHomeEntryId(homeEntryId) } : undefined
  }

  return searchId ? { origin, originId: searchId } : undefined
}
