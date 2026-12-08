import React from 'react'

import { UserProfile } from 'features/share/types'
import * as useMapSubscriptionHomeIdsToThematic from 'features/subscription/helpers/useMapSubscriptionHomeIdsToThematic'
import { SubscriptionTheme } from 'features/subscription/types'
import { beneficiaryUser, nonBeneficiaryUser } from 'fixtures/user'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { storage } from 'libs/storage'
import { mockAuthContextWithUser, mockAuthContextWithoutUser } from 'tests/AuthContextUtils'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent, waitFor } from 'tests/utils'

import { SubscribeButtonWithModals } from './SubscribeButtonWithModals'

jest.mock('libs/jwt/jwt')
jest.mock('features/auth/context/AuthContext')

jest
  .spyOn(useMapSubscriptionHomeIdsToThematic, 'useMapSubscriptionHomeIdsToThematic')
  .mockReturnValue(SubscriptionTheme.CINEMA)

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

const user = userEvent.setup()
jest.useFakeTimers()

describe('SubscribeButtonWithModals', () => {
  beforeEach(async () => {
    await storage.clear('times_user_subscribed_to_a_theme')
    setFeatureFlags()
  })

  it('should open logged out modal when user is not logged in', async () => {
    mockAuthContextWithoutUser({ persist: true })

    render(reactQueryProviderHOC(<SubscribeButtonWithModals homeId="fakeEntryId" />))

    await user.press(screen.getByLabelText('Suivre le thème'))

    expect(screen.getByText('Identifie-toi pour t’abonner à un thème')).toBeOnTheScreen()
  })

  it('should show inactive SubscribeButton when user is logged in and not subscribed yet', async () => {
    render(reactQueryProviderHOC(<SubscribeButtonWithModals homeId="fakeEntryId" />))

    expect(await screen.findByLabelText('Suivre le thème')).toBeOnTheScreen()
  })

  it('should show active SubscribeButton when user is logged in and already subscribed', async () => {
    mockAuthContextWithUser({
      ...beneficiaryUser,
      subscriptions: {
        marketingEmail: true,
        marketingPush: true,
        subscribedThemes: [SubscriptionTheme.CINEMA],
      },
    })

    render(reactQueryProviderHOC(<SubscribeButtonWithModals homeId="fakeEntryId" />))

    expect(await screen.findByLabelText('Thème déjà suivi')).toBeOnTheScreen()
  })

  it('should show notifications settings modal when user has no notifications activated and click on subscribe button', async () => {
    mockAuthContextWithUser(
      {
        ...beneficiaryUser,
        subscriptions: {
          marketingEmail: false,
          marketingPush: false,
          subscribedThemes: [],
        },
      },
      { persist: true }
    )

    render(reactQueryProviderHOC(<SubscribeButtonWithModals homeId="fakeEntryId" />))

    await user.press(screen.getByLabelText('Suivre le thème'))

    await waitFor(() => {
      expect(screen.getByText('Autoriser l’envoi d’e-mails')).toBeOnTheScreen()
    })
  })

  it('should show unsubscribe modal when user is already subscribed and click on subscribe button', async () => {
    mockAuthContextWithUser(
      {
        ...beneficiaryUser,
        subscriptions: {
          marketingEmail: true,
          marketingPush: true,
          subscribedThemes: [SubscriptionTheme.CINEMA],
        },
      },
      { persist: true }
    )

    render(reactQueryProviderHOC(<SubscribeButtonWithModals homeId="fakeEntryId" />))

    await user.press(screen.getByLabelText('Thème déjà suivi'))

    expect(
      screen.getByText('Es-tu sûr de ne plus vouloir suivre ce thème\u00a0?')
    ).toBeOnTheScreen()
  })

  it('should show subscription success modal when user subscribe to a thematic for the second time', async () => {
    mockAuthContextWithUser(beneficiaryUser, { persist: true })
    mockServer.patchApi<UserProfile>('/v1/profile', {})

    await storage.saveObject('times_user_subscribed_to_a_theme', 1)
    render(reactQueryProviderHOC(<SubscribeButtonWithModals homeId="fakeEntryId" />))

    await user.press(screen.getByLabelText('Suivre le thème'))

    expect(screen.getByText('Tu suis le thème "Cinéma"')).toBeOnTheScreen()
    expect(screen.getByText('Voir mes préférences')).toBeOnTheScreen()
  })

  it('should show snackbar when user subscribe to a thematic home for more than 3 times', async () => {
    mockAuthContextWithUser(beneficiaryUser, { persist: true })
    mockServer.patchApi<UserProfile>('/v1/profile', {})

    await storage.saveObject('times_user_subscribed_to_a_theme', 3)
    render(reactQueryProviderHOC(<SubscribeButtonWithModals homeId="fakeEntryId" />))

    await user.press(screen.getByLabelText('Suivre le thème'))

    expect(screen.getByTestId('snackbar-success')).toBeOnTheScreen()
    expect(
      screen.getByText(
        'Tu suis le thème “Cinéma”\u00a0! Tu peux gérer tes alertes depuis ton profil.'
      )
    ).toBeOnTheScreen()
  })

  it('should show SubscribeButton when user has a general public account', async () => {
    mockAuthContextWithUser(nonBeneficiaryUser)

    render(reactQueryProviderHOC(<SubscribeButtonWithModals homeId="fakeEntryId" />))

    expect(await screen.findByLabelText('Suivre le thème')).toBeOnTheScreen()
  })
})
