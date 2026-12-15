import { QueryCacheNotifyEvent, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { QueryKeys } from 'libs/queryKeys'

// Fresh profile: answered by /me during this session. A profile restored from the previous session, or merged with the
// answer of a profile update (setQueryData), is not. The events of the query cache tell them apart: an answer of /me
// identical to the cached profile keeps its reference, so the profile query itself changes nothing.
// The query observers are updated before the cache listeners: a render caused by isFresh reads the fresh profile.
export const useIsFreshUserProfile = () => {
  const queryClient = useQueryClient()
  const [isFresh, setIsFresh] = useState(false)

  useEffect(
    function followProfileLoads() {
      return queryClient.getQueryCache().subscribe((event: QueryCacheNotifyEvent) => {
        if (event.query.queryKey[0] !== QueryKeys.USER_PROFILE) return
        if (event.type === 'updated' && event.action.type === 'success' && !event.action.manual)
          setIsFresh(true)
      })
    },
    [queryClient]
  )

  return isFresh
}
