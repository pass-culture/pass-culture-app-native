import { QueryClient, dehydrate, hydrate } from '@tanstack/react-query'

import { UserProfileResponse } from 'api/gen'
import { useIsFreshUserProfile } from 'features/auth/helpers/useIsFreshUserProfile'
import { nonBeneficiaryUserFromAPI } from 'fixtures/user'
import { QueryKeys } from 'libs/queryKeys'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, renderHook } from 'tests/utils'

const profile: UserProfileResponse = nonBeneficiaryUserFromAPI

const renderIsFreshUserProfile = () => {
  let queryClient = new QueryClient()
  const { result } = renderHook(useIsFreshUserProfile, {
    wrapper: ({ children }) =>
      reactQueryProviderHOC(children, (client) => {
        queryClient = client
      }),
  })
  return { result, queryClient }
}

const loadProfileFromApi = (queryClient: QueryClient, answer: UserProfileResponse) =>
  act(async () => {
    await queryClient.fetchQuery({
      queryKey: [QueryKeys.USER_PROFILE],
      queryFn: async () => answer,
    })
  })

describe('useIsFreshUserProfile', () => {
  it('should not count the profile restored from the previous session', async () => {
    const previousSession = new QueryClient()
    previousSession.setQueryData([QueryKeys.USER_PROFILE], profile)
    const { result, queryClient } = renderIsFreshUserProfile()

    await act(async () => hydrate(queryClient, dehydrate(previousSession)))

    expect(result.current).toBe(false)
  })

  it('should not count the load of another query', async () => {
    const { result, queryClient } = renderIsFreshUserProfile()

    await act(async () => {
      await queryClient.fetchQuery({ queryKey: [QueryKeys.SETTINGS], queryFn: async () => ({}) })
    })

    expect(result.current).toBe(false)
  })

  // The profile update merges its answer into the cached profile, whose other fields may predate an activation
  it('should not count a profile written with setQueryData, as the profile update does', async () => {
    const { result, queryClient } = renderIsFreshUserProfile()

    act(() => {
      queryClient.setQueryData([QueryKeys.USER_PROFILE], profile)
    })

    expect(result.current).toBe(false)
  })

  it('should count the answer of /me, even identical to the cached profile', async () => {
    const { result, queryClient } = renderIsFreshUserProfile()
    act(() => {
      queryClient.setQueryData([QueryKeys.USER_PROFILE], profile)
    })

    await loadProfileFromApi(queryClient, JSON.parse(JSON.stringify(profile)))

    expect(result.current).toBe(true)
  })
})
