import { COOKIES_BY_CATEGORY } from 'features/cookies/CookiesPolicy'
import { getNestedNavigationFromState } from 'features/navigation/navigators/RootNavigator/linking/getNestedNavigationFromState'
import { customGetStateFromPath } from 'features/navigation/navigators/RootNavigator/linking/getStateFromPath'
import { linking } from 'features/navigation/navigators/RootNavigator/linking/linking'
// eslint-disable-next-line no-restricted-imports
import { firebaseAnalytics } from 'libs/firebase/analytics/analytics'
import { storage } from 'libs/storage'
import { storeUtmParams } from 'libs/utm'
import { waitFor } from 'tests/utils'

jest.mock('libs/utm', () => ({ storeUtmParams: jest.fn() }))

const COOKIES_CONSENT_KEY = 'cookies'

jest.mock('libs/firebase/analytics/analytics')

describe('getStateFromPath()', () => {
  it('should return state for path accueil', async () => {
    const path = 'accueil'
    const state = customGetStateFromPath(path, linking.config)
    const expectedState = {
      routes: [
        {
          name: 'TabNavigator',
          state: { routes: [{ name: 'Home', path }] },
        },
      ],
    }

    await waitFor(() => {
      expect(state).toEqual(expectedState)
    })
  })

  it('should return state for path offre/777', async () => {
    const path = 'offre/777'
    const state = customGetStateFromPath(path, linking.config)
    const expectedState = { routes: [{ name: 'Offer', params: { id: 777 }, path }] }

    expect(state).toEqual(expectedState)
  })

  it.each`
    path                                         | expectedParams
    ${'avis-du-club/777?from=chronicles'}        | ${{ offerId: 777, from: 'chronicles' }}
    ${'avis-du-club/777?adviceId=12'}            | ${{ offerId: 777, adviceId: 12 }}
    ${'avis-du-club/777/12'}                     | ${{ offerId: 777, adviceId: 12 }}
    ${'clubAdvices/777/12'}                      | ${{ offerId: 777, adviceId: 12 }}
    ${'ClubAdvices?offerId=777&from=chronicles'} | ${{ offerId: 777, from: 'chronicles' }}
  `('should open ClubAdvices for path $path', ({ path, expectedParams }) => {
    const state = customGetStateFromPath(path, linking.config)

    expect(getNestedNavigationFromState(state)).toEqual(['ClubAdvices', expectedParams])
  })

  // These paths are sent by the backend in emails (pass-culture-main EmailChangeAction)
  it.each`
    path                                | screen
    ${'changement-email/confirmation'}  | ${'ConfirmChangeEmail'}
    ${'changement-email/validation'}    | ${'ValidateEmailChange'}
    ${'suspension-compte/confirmation'} | ${'SuspendAccountConfirmation'}
  `('should open $screen for backend email path $path', ({ path, screen }) => {
    const state = customGetStateFromPath(`${path}?token=fake-token`, linking.config)

    expect(getNestedNavigationFromState(state)[0]).toEqual(screen)
  })

  describe('utm params', () => {
    describe('user has accepted customization cookies', () => {
      beforeAll(() => {
        storage.saveObject(COOKIES_CONSENT_KEY, {
          consent: {
            mandatory: COOKIES_BY_CATEGORY.essential,
            accepted: COOKIES_BY_CATEGORY.customization,
            refused: [...COOKIES_BY_CATEGORY.performance, ...COOKIES_BY_CATEGORY.marketing],
          },
        })
      })

      it('should save utm parameters in storage if available - offers', async () => {
        customGetStateFromPath(
          'offre/1188?utm_campaign=push_offre_local&utm_content=content&utm_gen=marketing&utm_medium=batch&utm_source=push',
          linking.config
        )

        await waitFor(() => {
          expect(storeUtmParams).toHaveBeenCalledWith({
            campaign: 'push_offre_local',
            content: 'content',
            gen: 'marketing',
            source: 'push',
            medium: 'batch',
          })
          expect(firebaseAnalytics.setDefaultEventParameters).toHaveBeenCalledWith({
            traffic_campaign: 'push_offre_local',
            traffic_content: 'content',
            traffic_gen: 'marketing',
            traffic_source: 'push',
            traffic_medium: 'batch',
          })
        })
      })

      it('should save utm parameters in storage if available - search', async () => {
        customGetStateFromPath(
          'recherche/?isDuo=true&utm_campaign=push_offre&utm_gen=marketing',
          linking.config
        )

        await waitFor(() => {
          expect(storeUtmParams).toHaveBeenCalledWith({
            campaign: 'push_offre',
            gen: 'marketing',
            content: null,
            source: null,
            medium: null,
          })
          expect(firebaseAnalytics.setDefaultEventParameters).toHaveBeenCalledWith({
            traffic_campaign: 'push_offre',
            traffic_content: null,
            traffic_gen: 'marketing',
            traffic_source: null,
            traffic_medium: null,
          })
        })
      })

      it('should not save utm parameters in storage if not available', async () => {
        customGetStateFromPath('offre/1188', linking.config)

        await waitFor(() => {
          expect(storeUtmParams).not.toHaveBeenCalled()
          expect(firebaseAnalytics.setDefaultEventParameters).toHaveBeenCalledWith({
            traffic_campaign: null,
            traffic_content: null,
            traffic_gen: null,
            traffic_source: null,
            traffic_medium: null,
          })
        })
      })
    })

    describe('user has refused customization cookies', () => {
      beforeAll(() => {
        storage.saveObject(COOKIES_CONSENT_KEY, {
          consent: {
            mandatory: COOKIES_BY_CATEGORY.essential,
            accepted: [...COOKIES_BY_CATEGORY.performance, ...COOKIES_BY_CATEGORY.marketing],
            refused: COOKIES_BY_CATEGORY.customization,
          },
        })
      })

      it('should not save utm parameters in storage', async () => {
        customGetStateFromPath(
          'offre/1188?utm_campaign=push_offre_local&utm_gen=marketing&utm_medium=batch&utm_source=push',
          linking.config
        )

        await waitFor(() => {
          expect(storeUtmParams).not.toHaveBeenCalled()
          expect(firebaseAnalytics.setDefaultEventParameters).toHaveBeenCalledWith({
            traffic_campaign: null,
            traffic_content: null,
            traffic_gen: null,
            traffic_source: null,
            traffic_medium: null,
          })
        })
      })
    })
  })
})
