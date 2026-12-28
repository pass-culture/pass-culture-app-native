import * as API from 'api/api'
import { UserProfile } from 'features/share/types'
import * as useMapSubscriptionHomeIdsToThematic from 'features/subscription/helpers/useMapSubscriptionHomeIdsToThematic'
import {
  Props as useThematicSubscriptionProps,
  useThematicSubscription,
} from 'features/subscription/helpers/useThematicSubscription'
import { SubscriptionTheme } from 'features/subscription/types'
import { beneficiaryUser } from 'fixtures/user'
import { analytics } from 'libs/analytics/provider'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, renderHook, waitFor } from 'tests/utils'
import { snackBarActions } from 'ui/designSystem/Snackbar/snackBar.store'

jest.useFakeTimers()
jest.mock('libs/jwt/jwt')
jest.mock('features/profile/pages/NotificationSettings/usePushPermission', () => ({
  usePushPermission: jest.fn(() => ({
    pushPermission: 'granted',
  })),
}))

const mockOpenSnackBar = jest.spyOn(snackBarActions, 'open')

jest
  .spyOn(useMapSubscriptionHomeIdsToThematic, 'useMapSubscriptionHomeIdsToThematic')
  .mockReturnValue(SubscriptionTheme.CINEMA)

const patchProfileSpy = jest.spyOn(API.api, 'patchNativeV1Profile')

const userWithNotificationsAndSubscribed: UserProfile = {
  ...beneficiaryUser,
  subscriptions: {
    marketingEmail: true,
    marketingPush: true,
    subscribedThemes: [SubscriptionTheme.CINEMA, SubscriptionTheme.ACTIVITES],
  },
}
const userWithoutNotificationsButWithSubscriptions: UserProfile = {
  ...beneficiaryUser,
  subscriptions: {
    marketingEmail: false,
    marketingPush: false,
    subscribedThemes: [SubscriptionTheme.CINEMA, SubscriptionTheme.ACTIVITES],
  },
}
const userWithNotificationsButNoSubscriptions: UserProfile = {
  ...beneficiaryUser,
  subscriptions: {
    marketingEmail: true,
    marketingPush: true,
    subscribedThemes: [],
  },
}
const userWithoutNotificationsAndWithoutSubscriptions: UserProfile = {
  ...beneficiaryUser,
  subscriptions: {
    marketingEmail: false,
    marketingPush: false,
    subscribedThemes: [],
  },
}
const homeId = 'homeId'

describe('useThematicSubscription', () => {
  describe('when the user has notifications on', () => {
    it('should give us the information that at least one notification is active', async () => {
      const { result } = renderUseThematicSubscription({
        user: userWithNotificationsButNoSubscriptions,
        thematic: SubscriptionTheme.CINEMA,
        homeId,
        onUpdateSubscriptionSuccess: jest.fn(),
      })

      await waitFor(() => {
        expect(result.current.isAtLeastOneNotificationTypeActivated).toBeTruthy()
      })
    })

    describe('when the user is already subscribed to the page', () => {
      it('should consider subscribe button active', async () => {
        const { result } = renderUseThematicSubscription({
          user: userWithNotificationsAndSubscribed,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        await waitFor(() => {
          expect(result.current.isSubscribeButtonActive).toBeTruthy()
        })
      })

      it('should unsubscribe when the user clicks the subscribe button', async () => {
        mockServer.patchApi('/v1/profile', {})
        const { result } = renderUseThematicSubscription({
          user: userWithNotificationsAndSubscribed,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        result.current.updateSubscription()

        await waitFor(() => {
          expect(patchProfileSpy).toHaveBeenCalledWith({
            subscriptions: {
              marketingEmail: true,
              marketingPush: true,
              subscribedThemes: [SubscriptionTheme.ACTIVITES],
            },
            origin: 'ThematicHome',
          })
        })
      })
    })

    describe("when the user isn't subscribed to the current page", () => {
      it('should consider subscribe button inactive', async () => {
        const { result } = renderUseThematicSubscription({
          user: userWithNotificationsButNoSubscriptions,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        await waitFor(() => {
          expect(result.current.isSubscribeButtonActive).toBeFalsy()
        })
      })

      it('should subscribe when the user clicks the subscribe button', async () => {
        mockServer.patchApi('/v1/profile', {})
        const { result } = renderUseThematicSubscription({
          user: userWithNotificationsButNoSubscriptions,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        result.current.updateSubscription()

        await waitFor(() => {
          expect(patchProfileSpy).toHaveBeenCalledWith({
            subscriptions: {
              marketingEmail: true,
              marketingPush: true,
              subscribedThemes: [SubscriptionTheme.CINEMA],
            },
            origin: 'ThematicHome',
          })
        })
      })
    })
  })

  describe('when the user has notifications off', () => {
    it('should give us the information that notifications are inactive', async () => {
      const { result } = renderUseThematicSubscription({
        user: userWithoutNotificationsAndWithoutSubscriptions,
        thematic: SubscriptionTheme.CINEMA,
        homeId,
        onUpdateSubscriptionSuccess: jest.fn(),
      })

      await waitFor(() => {
        expect(result.current.isAtLeastOneNotificationTypeActivated).toBeFalsy()
      })
    })

    describe('when the user is already subscribed to the page', () => {
      it('should consider subscribe button inactive', async () => {
        const { result } = renderUseThematicSubscription({
          user: userWithoutNotificationsButWithSubscriptions,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        await waitFor(() => {
          expect(result.current.isSubscribeButtonActive).toBeFalsy()
        })
      })

      it('should not change subscribed themes when the user clicks subscribe button', async () => {
        mockServer.patchApi('/v1/profile', {})
        const { result } = renderUseThematicSubscription({
          user: userWithoutNotificationsButWithSubscriptions,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        result.current.updateSettings({
          allowEmails: true,
          allowPush: true,
        })

        await waitFor(() => {
          expect(patchProfileSpy).toHaveBeenCalledWith({
            subscriptions: {
              marketingEmail: true,
              marketingPush: true,
              subscribedThemes: [SubscriptionTheme.CINEMA, SubscriptionTheme.ACTIVITES],
            },
            origin: 'Profile',
          })
        })
      })
    })

    describe("when the user isn't subscribed to the current page", () => {
      it('should consider subscribe button inactive', async () => {
        const { result } = renderUseThematicSubscription({
          user: userWithoutNotificationsAndWithoutSubscriptions,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        await waitFor(() => {
          expect(result.current.isSubscribeButtonActive).toBeFalsy()
        })
      })

      it('should subscribe when the user clicks the subscribe button', async () => {
        mockServer.patchApi('/v1/profile', {})
        const { result } = renderUseThematicSubscription({
          user: userWithoutNotificationsAndWithoutSubscriptions,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        result.current.updateSettings({
          allowEmails: true,
          allowPush: true,
        })

        await waitFor(() => {
          expect(patchProfileSpy).toHaveBeenCalledWith({
            subscriptions: {
              marketingEmail: true,
              marketingPush: true,
              subscribedThemes: [SubscriptionTheme.CINEMA],
            },
            origin: 'Profile',
          })
        })
      })
    })

    describe("when we don't have the user", () => {
      it('should default to false for marketingEmail and marketingPush', async () => {
        mockServer.patchApi('/v1/profile', {})
        const { result } = renderUseThematicSubscription({
          user: undefined,
          thematic: SubscriptionTheme.CINEMA,
          homeId,
          onUpdateSubscriptionSuccess: jest.fn(),
        })

        result.current.updateSettings({
          allowEmails: false,
          allowPush: false,
        })

        await waitFor(() => {
          expect(patchProfileSpy).toHaveBeenCalledWith({
            subscriptions: {
              marketingEmail: false,
              marketingPush: false,
              subscribedThemes: [SubscriptionTheme.CINEMA],
            },
            origin: 'Profile',
          })
        })
      })
    })
  })

  describe('when the stored themes contain an unknown value', () => {
    const userWithUnknownStoredTheme: UserProfile = {
      ...beneficiaryUser,
      subscriptions: {
        marketingEmail: true,
        marketingPush: true,
        subscribedThemes: [SubscriptionTheme.CINEMA, 'unknown_theme'],
      },
    }

    it('should only send known themes when the user subscribes from a venue', async () => {
      mockServer.patchApi('/v1/profile', {})
      const { result } = renderUseThematicSubscription({
        user: userWithUnknownStoredTheme,
        thematic: SubscriptionTheme.MUSIQUE,
        venueId: 'venueId',
        onUpdateSubscriptionSuccess: jest.fn(),
      })

      await act(async () => {
        result.current.updateSubscription()
      })

      expect(patchProfileSpy).toHaveBeenCalledWith({
        subscriptions: {
          marketingEmail: true,
          marketingPush: true,
          subscribedThemes: [SubscriptionTheme.CINEMA, SubscriptionTheme.MUSIQUE],
        },
        origin: 'Venue',
      })
      expect(mockOpenSnackBar).not.toHaveBeenCalled()
    })

    it('should only send known themes when the user unsubscribes from a thematic home', async () => {
      mockServer.patchApi('/v1/profile', {})
      const { result } = renderUseThematicSubscription({
        user: userWithUnknownStoredTheme,
        thematic: SubscriptionTheme.CINEMA,
        homeId,
        onUpdateSubscriptionSuccess: jest.fn(),
      })

      await act(async () => {
        result.current.updateSubscription()
      })

      expect(patchProfileSpy).toHaveBeenCalledWith({
        subscriptions: {
          marketingEmail: true,
          marketingPush: true,
          subscribedThemes: [],
        },
        origin: 'ThematicHome',
      })
    })

    it('should only send known themes when the user updates their settings', async () => {
      mockServer.patchApi('/v1/profile', {})
      const { result } = renderUseThematicSubscription({
        user: userWithUnknownStoredTheme,
        thematic: SubscriptionTheme.MUSIQUE,
        homeId,
        onUpdateSubscriptionSuccess: jest.fn(),
      })

      await act(async () => {
        result.current.updateSettings({ allowEmails: true, allowPush: false })
      })

      expect(patchProfileSpy).toHaveBeenCalledWith({
        subscriptions: {
          marketingEmail: true,
          marketingPush: false,
          subscribedThemes: [SubscriptionTheme.CINEMA, SubscriptionTheme.MUSIQUE],
        },
        origin: 'Profile',
      })
    })
  })

  describe('API calls', () => {
    it('should show a snackbar when settings update fails', async () => {
      mockServer.patchApi('/v1/profile', {
        responseOptions: { statusCode: 400, data: {} },
      })

      const { result } = renderUseThematicSubscription({
        user: userWithNotificationsButNoSubscriptions,
        thematic: SubscriptionTheme.CINEMA,
        homeId,
        onUpdateSubscriptionSuccess: jest.fn(),
      })

      await act(async () => {
        result.current.updateSettings({
          allowEmails: true,
          allowPush: true,
        })
      })

      expect(mockOpenSnackBar).toHaveBeenCalledWith(
        'Une erreur est survenue, veuillez réessayer',
        'error'
      )
    })

    it('should call onSuccess when subscription update succeeds', async () => {
      mockServer.patchApi('/v1/profile', {})
      const onUpdateSubscriptionSuccessMock = jest.fn()

      const { result } = renderUseThematicSubscription({
        user: userWithNotificationsButNoSubscriptions,
        thematic: SubscriptionTheme.CINEMA,
        homeId,
        onUpdateSubscriptionSuccess: onUpdateSubscriptionSuccessMock,
      })

      await act(async () => {
        result.current.updateSubscription()
      })

      expect(onUpdateSubscriptionSuccessMock).toHaveBeenCalledTimes(1)
    })
  })

  describe('Analytics', () => {
    it('should log when the user subscribes', async () => {
      mockServer.patchApi('/v1/profile', {})
      const { result } = renderUseThematicSubscription({
        user: userWithNotificationsButNoSubscriptions,
        thematic: SubscriptionTheme.CINEMA,
        homeId,
        onUpdateSubscriptionSuccess: jest.fn(),
      })

      await act(async () => {
        result.current.updateSubscription()
      })

      expect(analytics.logSubscriptionUpdate).toHaveBeenCalledWith({
        from: 'thematicHome',
        type: 'in',
        entryId: homeId,
      })
    })

    it('should log when the user unsubscribes', async () => {
      mockServer.patchApi('/v1/profile', {})
      const { result } = renderUseThematicSubscription({
        user: userWithNotificationsAndSubscribed,
        thematic: SubscriptionTheme.CINEMA,
        homeId,
        onUpdateSubscriptionSuccess: jest.fn(),
      })

      await act(async () => {
        result.current.updateSubscription()
      })

      expect(analytics.logSubscriptionUpdate).toHaveBeenCalledWith({
        from: 'thematicHome',
        type: 'out',
        entryId: homeId,
      })
    })
  })
})

function renderUseThematicSubscription(props: useThematicSubscriptionProps) {
  return renderHook(() => useThematicSubscription(props), {
    wrapper: ({ children }) => reactQueryProviderHOC(children),
  })
}
