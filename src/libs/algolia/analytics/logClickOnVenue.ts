import AlgoliaSearchInsights from 'search-insights'

import { CookieNameEnum } from 'features/cookies/enums'
import { getAcceptedCookieConsent } from 'features/cookies/helpers/getAcceptedCookieConsent'
import { AlgoliaAnalyticsEvents } from 'libs/algolia/types'
import { env } from 'libs/environment/env'
import { captureMonitoringError } from 'libs/monitoring/errors'

export const logClickOnVenue = async ({ objectID, position, queryID }: AlgoliaAnalyticsEvents) => {
  const hasAcceptedAlgoliaInsights = await getAcceptedCookieConsent(CookieNameEnum.ALGOLIA_INSIGHTS)
  if (!hasAcceptedAlgoliaInsights) return

  if (!queryID) {
    return captureMonitoringError(
      'Algolia Analytics: logClickOnVenue called without any QueryID set'
    )
  }

  await AlgoliaSearchInsights('clickedObjectIDsAfterSearch', {
    eventName: 'Venue Clicked',
    index: env.ALGOLIA_OFFERS_INDEX_NAME,
    queryID,
    objectIDs: [objectID],

    // for Algolia, position start at 1 instead of 0
    positions: [position + 1],
  })
}
