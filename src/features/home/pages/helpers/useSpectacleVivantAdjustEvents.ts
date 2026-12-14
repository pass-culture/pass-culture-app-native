import { useFocusEffect } from '@react-navigation/native'
import { useCallback } from 'react'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { Adjust } from 'libs/adjust/adjust'
import { useIsAdjustReady } from 'libs/adjust/store/adjustStore'
import { getContentfulHomeId } from 'libs/contentful/contentfulHomeIdByCategory'
import { AdjustEvents } from 'shared/adjust/adjustEvents'

export const useSpectacleVivantAdjustEvents = (homeId: string) => {
  const isAdjustReady = useIsAdjustReady()

  useFocusEffect(
    useCallback(() => {
      // The Adjust SDK drops the events sent before its initialization, which follows the Adjust cookies consent
      // (at launch, a few milliseconds after it): isAdjustReady covers both and re-runs the effect once ready
      if (!isAdjustReady) return
      if (homeId !== getContentfulHomeId(SearchGroupNameEnumv2.SPECTACLES)) return
      Adjust.logEvent(AdjustEvents.SPECTACLE_VIVANT)
    }, [homeId, isAdjustReady])
  )
}
