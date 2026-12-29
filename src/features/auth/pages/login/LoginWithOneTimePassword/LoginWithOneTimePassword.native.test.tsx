import React from 'react'
import { AccessibilityInfo } from 'react-native'

import { useRoute } from '__mocks__/@react-navigation/native'
import { useOneTimePassword } from 'features/auth/pages/login/LoginWithOneTimePassword/helpers/useOneTimePassword'
import { act, render, screen, userEvent } from 'tests/utils'

import { LoginWithOneTimePassword } from './LoginWithOneTimePassword'

jest.mock('features/auth/pages/login/LoginWithOneTimePassword/helpers/useOneTimePassword')
const mockUseOneTimePassword = jest.mocked(useOneTimePassword)

type OneTimePasswordState = ReturnType<typeof useOneTimePassword>

const mockHandleRequestOtpChallenge = jest.fn()
const mockHandleSendOtpResponse = jest.fn()

const ROUTE_PARAMS = { mfaToken: 'mfaToken' }
const INPUT_LABEL = 'Saisis le code de vérification que tu as reçu à ton adresse e-mail'
const FIRST_INPUT_LABEL = `${INPUT_LABEL} - caractère 1 sur 6`
const INVALID_CODE_MESSAGE = 'Le code renseigné est incorrect'

const nowInSeconds = () => Math.floor(Date.now() / 1000)

const renderLoginWithOneTimePassword = (state: Partial<OneTimePasswordState> = {}) => {
  mockUseOneTimePassword.mockReturnValue({
    canRequestOtpChallengeAt: undefined,
    otpLength: 6,
    remainingAttempts: undefined,
    isPending: false,
    handleRequestOtpChallenge: mockHandleRequestOtpChallenge,
    handleSendOtpResponse: mockHandleSendOtpResponse,
    ...state,
  })

  return render(<LoginWithOneTimePassword />)
}

const submitCode = async () => {
  await user.paste(screen.getByLabelText(FIRST_INPUT_LABEL), '123456')
  await user.press(screen.getByRole('button', { name: 'Continuer' }))
}

const rejectSubmittedCode = () =>
  mockHandleSendOtpResponse.mockImplementationOnce((_code, handleInvalidResponse) =>
    handleInvalidResponse()
  )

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
    useRoute.mockReturnValue({ params: ROUTE_PARAMS })
    mockHandleRequestOtpChallenge.mockImplementation((handleNewChallengeSent) =>
      handleNewChallengeSent?.()
    )
  })

  it('should match snapshot', () => {
    renderLoginWithOneTimePassword()

    expect(screen).toMatchSnapshot()
  })

  it('should give the route params to useOneTimePassword', () => {
    renderLoginWithOneTimePassword()

    expect(mockUseOneTimePassword).toHaveBeenCalledWith(ROUTE_PARAMS, expect.any(Function))
  })

  it('should request a first code only once', () => {
    const { rerender } = renderLoginWithOneTimePassword()
    rerender(<LoginWithOneTimePassword />)

    expect(mockHandleRequestOtpChallenge).toHaveBeenCalledTimes(1)
  })

  it('should display as many inputs as the code length', () => {
    renderLoginWithOneTimePassword({ otpLength: 8 })

    expect(screen.getAllByLabelText(new RegExp(`${INPUT_LABEL} - caractère`))).toHaveLength(8)
  })

  describe('continue button', () => {
    it('should be disabled when the code is incomplete', () => {
      renderLoginWithOneTimePassword()

      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled()
    })

    it('should be disabled while a request is pending', async () => {
      renderLoginWithOneTimePassword({ isPending: true })

      await user.paste(screen.getByLabelText(FIRST_INPUT_LABEL), '123456')

      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled()
    })

    it('should send the code when it is complete', async () => {
      renderLoginWithOneTimePassword()

      await submitCode()

      expect(mockHandleSendOtpResponse).toHaveBeenCalledWith('123456', expect.any(Function))
    })
  })

  describe('invalid code', () => {
    it('should display an error message and the remaining attempts', async () => {
      rejectSubmittedCode()
      renderLoginWithOneTimePassword({ remainingAttempts: 3 })

      await submitCode()

      expect(
        screen.getByText(INVALID_CODE_MESSAGE, { includeHiddenElements: true })
      ).toBeOnTheScreen()
      expect(screen.getByText('3 essais')).toBeOnTheScreen()
    })

    it('should clear the error message when the code changes', async () => {
      rejectSubmittedCode()
      renderLoginWithOneTimePassword()

      await submitCode()
      await user.type(screen.getByLabelText(FIRST_INPUT_LABEL), '{Backspace}')

      expect(
        screen.queryByText(INVALID_CODE_MESSAGE, { includeHiddenElements: true })
      ).not.toBeOnTheScreen()
    })
  })

  describe('unhandled errors', () => {
    const UNEXPECTED_ERROR_MESSAGE = 'Un problème est survenu, réessaie plus tard.'

    it('should display the error message given when the code cannot be sent', async () => {
      mockHandleSendOtpResponse.mockImplementationOnce(() => {
        const [, setErrorMessage] = mockUseOneTimePassword.mock.lastCall ?? []
        setErrorMessage?.(UNEXPECTED_ERROR_MESSAGE)
      })
      renderLoginWithOneTimePassword()

      await submitCode()

      expect(
        screen.getByText(UNEXPECTED_ERROR_MESSAGE, { includeHiddenElements: true })
      ).toBeOnTheScreen()
    })

    it('should announce the error message to screen readers', async () => {
      const announceSpy = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      mockHandleSendOtpResponse.mockImplementationOnce(() => {
        const [, setErrorMessage] = mockUseOneTimePassword.mock.lastCall ?? []
        setErrorMessage?.(UNEXPECTED_ERROR_MESSAGE)
      })
      renderLoginWithOneTimePassword()

      await submitCode()

      expect(announceSpy).toHaveBeenCalledWith(UNEXPECTED_ERROR_MESSAGE, { queue: true })
    })

    it('should clear the error message when a new code is requested', async () => {
      mockHandleSendOtpResponse.mockImplementationOnce(() => {
        const [, setErrorMessage] = mockUseOneTimePassword.mock.lastCall ?? []
        setErrorMessage?.(UNEXPECTED_ERROR_MESSAGE)
      })
      renderLoginWithOneTimePassword()

      await submitCode()
      await user.press(screen.getByRole('button', { name: 'Renvoyer l’email' }))

      expect(
        screen.queryByText(UNEXPECTED_ERROR_MESSAGE, { includeHiddenElements: true })
      ).not.toBeOnTheScreen()
    })
  })

  it('should display the last attempt banner when only one attempt remains', () => {
    renderLoginWithOneTimePassword({ remainingAttempts: 1 })

    expect(screen.getByText('Attention, il ne te reste qu’un essai.')).toBeOnTheScreen()
  })

  describe('resend button', () => {
    it('should request a new code and display the new code banner', async () => {
      renderLoginWithOneTimePassword()

      await user.press(screen.getByRole('button', { name: 'Renvoyer l’email' }))

      expect(mockHandleRequestOtpChallenge).toHaveBeenCalledTimes(2)
      expect(screen.getByText('Un nouveau code t’a été envoyé.')).toBeOnTheScreen()
    })

    it('should be disabled with a countdown until a new code can be requested', () => {
      renderLoginWithOneTimePassword({ canRequestOtpChallengeAt: nowInSeconds() + 30 })

      expect(screen.getByRole('button', { name: 'Renvoyer l’email' })).toBeDisabled()
      expect(screen.getByText('30 secondes')).toBeOnTheScreen()
    })

    it('should be enabled once the countdown is over', () => {
      renderLoginWithOneTimePassword({ canRequestOtpChallengeAt: nowInSeconds() + 2 })

      act(() => {
        jest.advanceTimersByTime(3000)
      })

      expect(screen.getByRole('button', { name: 'Renvoyer l’email' })).toBeEnabled()
      expect(screen.queryByText(/Tu pourras effectuer une nouvelle demande/)).not.toBeOnTheScreen()
    })
  })

  describe('information above the buttons', () => {
    it('should display the countdown above the buttons', () => {
      renderLoginWithOneTimePassword({ canRequestOtpChallengeAt: nowInSeconds() + 30 })

      const texts = ['Tu pourras effectuer une nouvelle demande', 'Continuer']

      expect(sortByRenderOrder(texts)).toEqual(texts)
    })

    it('should display the new code banner, the countdown and the last attempt banner in this order', async () => {
      const { rerender } = renderLoginWithOneTimePassword({ remainingAttempts: 1 })
      await user.press(screen.getByRole('button', { name: 'Renvoyer l’email' }))

      mockUseOneTimePassword.mockReturnValueOnce({
        ...mockUseOneTimePassword.mock.results.at(-1)?.value,
        canRequestOtpChallengeAt: nowInSeconds() + 30,
      })
      rerender(<LoginWithOneTimePassword />)

      const texts = [
        'Un nouveau code t’a été envoyé.',
        'Tu pourras effectuer une nouvelle demande',
        'Attention, il ne te reste qu’un essai.',
        'Continuer',
      ]

      expect(sortByRenderOrder(texts)).toEqual(texts)
    })

    it('should display the remaining attempts above the buttons, below the information', async () => {
      rejectSubmittedCode()
      renderLoginWithOneTimePassword({
        remainingAttempts: 2,
        canRequestOtpChallengeAt: nowInSeconds() + 30,
      })

      await submitCode()

      const texts = [
        'Tu pourras effectuer une nouvelle demande',
        'Attention, il te reste',
        'Continuer',
      ]

      expect(sortByRenderOrder(texts)).toEqual(texts)
    })
  })
})
