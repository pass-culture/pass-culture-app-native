import React from 'react'
import { AccessibilityInfo } from 'react-native'

import { useRoute } from '__mocks__/@react-navigation/native'
import { api } from 'api/api'
import { OtpChallengeResponseV3, OtpResponseV3 } from 'api/gen'
import { analytics } from 'libs/analytics/provider'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, render, screen, userEvent, waitFor } from 'tests/utils'

import { LoginWithOneTimePassword } from './LoginWithOneTimePassword'

jest.mock('features/auth/helpers/useSigninSuccess', () => ({
  useSigninSuccess: () => jest.fn(),
}))

const postOtpChallengeSpy = jest.spyOn(api, 'postNativeV3OtpChallenge')
const postOtpResponseSpy = jest.spyOn(api, 'postNativeV3OtpResponse')

const MFA_TOKEN = 'mfaToken'
const NEW_MFA_TOKEN = 'newMfaToken'
const INPUT_LABEL = 'Saisis le code de vérification que tu as reçu à ton adresse e-mail'
const FIRST_INPUT_LABEL = `${INPUT_LABEL} - caractère 1 sur 6`
const INVALID_CODE_MESSAGE = 'Le code renseigné est incorrect'
const UNEXPECTED_ERROR_MESSAGE = 'Un problème est survenu, réessaie plus tard.'

const nowInSeconds = () => Math.floor(Date.now() / 1000)

const mockOtpChallenge = (response: Partial<OtpChallengeResponseV3> = {}) =>
  mockServer.postApi<OtpChallengeResponseV3>('/v3/otp/challenge', {
    charCount: 6,
    expiration: nowInSeconds() + 600,
    mfaToken: NEW_MFA_TOKEN,
    newEmailSent: true,
    nextEmailAt: nowInSeconds(),
    retryLeft: 5,
    ...response,
  })

const buildInvalidOtpResponse = (response: Partial<OtpResponseV3> = {}): OtpResponseV3 => ({
  charCount: 6,
  expiration: nowInSeconds() + 600,
  mfaToken: NEW_MFA_TOKEN,
  nextEmailAt: nowInSeconds(),
  retryLeft: 4,
  sessionTokens: null,
  ...response,
})

const mockInvalidOtpResponse = (response: Partial<OtpResponseV3> = {}) =>
  mockServer.postApi<OtpResponseV3>('/v3/otp/response', buildInvalidOtpResponse(response))

const renderLoginWithOneTimePassword = async () => {
  render(reactQueryProviderHOC(<LoginWithOneTimePassword />))
  await waitFor(() => expect(postOtpChallengeSpy).toHaveBeenCalledTimes(1))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled())
}

const submitCode = async () => {
  await user.paste(screen.getByLabelText(FIRST_INPUT_LABEL), '123456')
  await user.press(screen.getByRole('button', { name: 'Continuer' }))
}

const pressResendButton = () => user.press(screen.getByRole('button', { name: 'Renvoyer l’email' }))

const sortByRenderOrder = (texts: string[]) => {
  const renderedTree = JSON.stringify(screen.toJSON())

  return texts
    .filter((text) => renderedTree.includes(text))
    .sort((a, b) => renderedTree.indexOf(a) - renderedTree.indexOf(b))
}

jest.useFakeTimers()
const user = userEvent.setup()

describe('LoginWithOneTimePassword', () => {
  beforeEach(() => {
    useRoute.mockReturnValue({ params: { mfaToken: MFA_TOKEN } })
  })

  it('should match snapshot', async () => {
    mockOtpChallenge()
    await renderLoginWithOneTimePassword()

    expect(screen).toMatchSnapshot()
  })

  it('should request a first code with the mfaToken from the route params', async () => {
    mockOtpChallenge()
    await renderLoginWithOneTimePassword()

    expect(postOtpChallengeSpy).toHaveBeenCalledWith({ mfaToken: MFA_TOKEN })
  })

  it('should request a first code only once', async () => {
    mockOtpChallenge()
    await renderLoginWithOneTimePassword()

    screen.rerender(reactQueryProviderHOC(<LoginWithOneTimePassword />))

    expect(postOtpChallengeSpy).toHaveBeenCalledTimes(1)
  })

  it('should display as many inputs as the code length', async () => {
    mockOtpChallenge({ charCount: 8 })
    await renderLoginWithOneTimePassword()

    expect(
      await screen.findAllByLabelText(new RegExp(`${INPUT_LABEL} - caractère . sur 8`))
    ).toHaveLength(8)
  })

  describe('continue button', () => {
    it('should be disabled when the code is incomplete', async () => {
      mockOtpChallenge()
      await renderLoginWithOneTimePassword()

      await user.paste(screen.getByLabelText(FIRST_INPUT_LABEL), '123')

      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled()
    })

    it('should be disabled while a request is pending', async () => {
      mockOtpChallenge()
      await renderLoginWithOneTimePassword()
      mockServer.postApi<OtpResponseV3>('/v3/otp/response', {
        requestOptions: { persist: true },
        responseOptions: { delay: 10_000, data: buildInvalidOtpResponse() },
      })

      await submitCode()

      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled()

      await act(() => jest.advanceTimersByTimeAsync(10_000))
    })

    it('should send the code with the mfaToken returned by the first request', async () => {
      mockOtpChallenge()
      mockInvalidOtpResponse()
      await renderLoginWithOneTimePassword()

      await submitCode()

      await waitFor(() =>
        expect(postOtpResponseSpy).toHaveBeenCalledWith({
          mfaToken: NEW_MFA_TOKEN,
          response: '123456',
        })
      )
    })
  })

  describe('invalid code', () => {
    it('should display an error message and the remaining attempts', async () => {
      mockOtpChallenge()
      mockInvalidOtpResponse({ retryLeft: 3 })
      await renderLoginWithOneTimePassword()

      await submitCode()

      expect(
        await screen.findByText(INVALID_CODE_MESSAGE, { includeHiddenElements: true })
      ).toBeOnTheScreen()
      expect(screen.getByText('3 essais')).toBeOnTheScreen()
    })

    it('should clear the error message when the code changes', async () => {
      mockOtpChallenge()
      mockInvalidOtpResponse()
      await renderLoginWithOneTimePassword()

      await submitCode()
      await screen.findByText(INVALID_CODE_MESSAGE, { includeHiddenElements: true })
      await user.type(screen.getByLabelText(FIRST_INPUT_LABEL), '{Backspace}')

      expect(
        screen.queryByText(INVALID_CODE_MESSAGE, { includeHiddenElements: true })
      ).not.toBeOnTheScreen()
    })
  })

  describe('unhandled errors', () => {
    const mockOtpResponseServerError = () =>
      mockServer.postApi('/v3/otp/response', { responseOptions: { statusCode: 500, data: {} } })

    it('should display an error message when the code cannot be sent', async () => {
      mockOtpChallenge()
      mockOtpResponseServerError()
      await renderLoginWithOneTimePassword()

      await submitCode()

      expect(
        await screen.findByText(UNEXPECTED_ERROR_MESSAGE, { includeHiddenElements: true })
      ).toBeOnTheScreen()
    })

    it('should announce the error message to screen readers', async () => {
      const announceSpy = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      mockOtpChallenge()
      mockOtpResponseServerError()
      await renderLoginWithOneTimePassword()

      await submitCode()

      await waitFor(() =>
        expect(announceSpy).toHaveBeenCalledWith(UNEXPECTED_ERROR_MESSAGE, { queue: true })
      )
    })

    it('should clear the error message when a new code is requested', async () => {
      mockOtpChallenge()
      mockOtpResponseServerError()
      await renderLoginWithOneTimePassword()

      await submitCode()
      await screen.findByText(UNEXPECTED_ERROR_MESSAGE, { includeHiddenElements: true })
      await pressResendButton()

      expect(
        screen.queryByText(UNEXPECTED_ERROR_MESSAGE, { includeHiddenElements: true })
      ).not.toBeOnTheScreen()
    })
  })

  it('should display the last attempt banner when only one attempt remains', async () => {
    mockOtpChallenge({ retryLeft: 1 })
    await renderLoginWithOneTimePassword()

    expect(await screen.findByText('Attention, il ne te reste qu’un essai.')).toBeOnTheScreen()
  })

  describe('resend button', () => {
    it('should request a new code and display the new code banner', async () => {
      mockOtpChallenge()
      await renderLoginWithOneTimePassword()

      await pressResendButton()

      expect(await screen.findByText('Un nouveau code t’a été envoyé.')).toBeOnTheScreen()
      expect(postOtpChallengeSpy).toHaveBeenCalledTimes(2)
    })

    it('should log the resend email click', async () => {
      mockOtpChallenge()
      await renderLoginWithOneTimePassword()

      await pressResendButton()

      expect(analytics.logResendOneTimePasswordEmail).toHaveBeenCalledTimes(1)
    })

    it('should not log a resend email click for the first code request', async () => {
      mockOtpChallenge()
      await renderLoginWithOneTimePassword()

      expect(analytics.logResendOneTimePasswordEmail).not.toHaveBeenCalled()
    })

    it('should be disabled with a countdown until a new code can be requested', async () => {
      mockOtpChallenge({ nextEmailAt: nowInSeconds() + 30 })
      await renderLoginWithOneTimePassword()

      expect(await screen.findByText('30 secondes')).toBeOnTheScreen()
      expect(screen.getByRole('button', { name: 'Renvoyer l’email' })).toBeDisabled()
    })

    it('should be enabled once the countdown is over', async () => {
      mockOtpChallenge({ nextEmailAt: nowInSeconds() + 2 })
      await renderLoginWithOneTimePassword()
      await screen.findByText(/Tu pourras effectuer une nouvelle demande/)

      act(() => {
        jest.advanceTimersByTime(3000)
      })

      expect(screen.getByRole('button', { name: 'Renvoyer l’email' })).toBeEnabled()
      expect(screen.queryByText(/Tu pourras effectuer une nouvelle demande/)).not.toBeOnTheScreen()
    })
  })

  describe('information above the buttons', () => {
    it('should display the countdown above the buttons', async () => {
      mockOtpChallenge({ nextEmailAt: nowInSeconds() + 30 })
      await renderLoginWithOneTimePassword()
      await screen.findByText(/Tu pourras effectuer une nouvelle demande/)

      const texts = ['Tu pourras effectuer une nouvelle demande', 'Continuer']

      expect(sortByRenderOrder(texts)).toEqual(texts)
    })

    it('should display the new code banner, the countdown and the last attempt banner in this order', async () => {
      mockOtpChallenge({ retryLeft: 1 })
      await renderLoginWithOneTimePassword()
      mockOtpChallenge({ retryLeft: 1, nextEmailAt: nowInSeconds() + 30 })

      await pressResendButton()
      await screen.findByText(/Tu pourras effectuer une nouvelle demande/)

      const texts = [
        'Un nouveau code t’a été envoyé.',
        'Tu pourras effectuer une nouvelle demande',
        'Attention, il ne te reste qu’un essai.',
        'Continuer',
      ]

      expect(sortByRenderOrder(texts)).toEqual(texts)
    })

    it('should display the remaining attempts above the buttons, below the information', async () => {
      mockOtpChallenge({ nextEmailAt: nowInSeconds() + 30 })
      mockInvalidOtpResponse({ retryLeft: 2, nextEmailAt: nowInSeconds() + 30 })
      await renderLoginWithOneTimePassword()

      await submitCode()
      await screen.findByText(/Attention, il te reste/)

      const texts = [
        'Tu pourras effectuer une nouvelle demande',
        'Attention, il te reste',
        'Continuer',
      ]

      expect(sortByRenderOrder(texts)).toEqual(texts)
    })
  })
})
