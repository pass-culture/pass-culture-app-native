import { replace } from '__mocks__/@react-navigation/native'
import { api } from 'api/api'
import { OtpChallengeResponseV3, OtpResponseV3, UserAuthenticatedV3 } from 'api/gen'
import { analytics } from 'libs/analytics/provider'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, renderHook, waitFor } from 'tests/utils'

import { useOneTimePassword } from './useOneTimePassword'

const mockOnSignInSuccess = jest.fn()
jest.mock('features/auth/helpers/useSigninSuccess', () => ({
  useSigninSuccess: () => mockOnSignInSuccess,
}))

const mockGoBack = jest.fn()
jest.mock('features/navigation/useGoBack', () => ({
  useGoBack: () => ({ goBack: mockGoBack }),
}))

const postOtpChallengeSpy = jest.spyOn(api, 'postNativeV3OtpChallenge')
const postOtpResponseSpy = jest.spyOn(api, 'postNativeV3OtpResponse')

const MFA_TOKEN = 'mfaToken'
const NEW_MFA_TOKEN = 'newMfaToken'
const BAN_EXPIRATION = 1_800_000_000

const CHALLENGE_RESPONSE: OtpChallengeResponseV3 = {
  charCount: 8,
  expiration: 1_700_000_600,
  mfaToken: NEW_MFA_TOKEN,
  newEmailSent: true,
  nextEmailAt: 1_700_000_060,
  retryLeft: 4,
}

const INVALID_CODE_RESPONSE: OtpResponseV3 = {
  charCount: 6,
  expiration: 1_700_000_600,
  mfaToken: NEW_MFA_TOKEN,
  nextEmailAt: 1_700_000_120,
  retryLeft: 2,
  sessionTokens: null,
}

const SESSION_TOKENS = { accessToken: 'accessToken' } as unknown as UserAuthenticatedV3

const mockSetErrorMessage = jest.fn()

const renderUseOneTimePassword = () =>
  renderHook(() => useOneTimePassword({ mfaToken: MFA_TOKEN }, mockSetErrorMessage), {
    wrapper: ({ children }) => reactQueryProviderHOC(children),
  })

describe('useOneTimePassword', () => {
  it('should expose a default code length before the first challenge', () => {
    const { result } = renderUseOneTimePassword()

    expect(result.current.otpLength).toBe(6)
  })

  describe('handleRequestOtpChallenge', () => {
    it('should request a challenge with the mfaToken from the route params', async () => {
      mockServer.postApi<OtpChallengeResponseV3>('/v3/otp/challenge', CHALLENGE_RESPONSE)
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleRequestOtpChallenge())

      await waitFor(() => expect(postOtpChallengeSpy).toHaveBeenCalledWith({ mfaToken: MFA_TOKEN }))
    })

    it('should expose the challenge data', async () => {
      mockServer.postApi<OtpChallengeResponseV3>('/v3/otp/challenge', CHALLENGE_RESPONSE)
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleRequestOtpChallenge())

      await waitFor(() => expect(result.current.otpLength).toBe(8))

      expect(result.current.canRequestOtpChallengeAt).toBe(CHALLENGE_RESPONSE.nextEmailAt)
      expect(result.current.remainingAttempts).toBe(CHALLENGE_RESPONSE.retryLeft)
    })

    it('should notify when a new email has been sent', async () => {
      mockServer.postApi<OtpChallengeResponseV3>('/v3/otp/challenge', CHALLENGE_RESPONSE)
      const handleNewChallengeSent = jest.fn()
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleRequestOtpChallenge(handleNewChallengeSent))

      await waitFor(() => expect(handleNewChallengeSent).toHaveBeenCalledTimes(1))
    })

    it('should not notify when no new email has been sent', async () => {
      mockServer.postApi<OtpChallengeResponseV3>('/v3/otp/challenge', {
        ...CHALLENGE_RESPONSE,
        newEmailSent: false,
      })
      const handleNewChallengeSent = jest.fn()
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleRequestOtpChallenge(handleNewChallengeSent))

      await waitFor(() => expect(result.current.otpLength).toBe(8))

      expect(handleNewChallengeSent).not.toHaveBeenCalled()
    })

    it('should use the mfaToken returned by the challenge for the next request', async () => {
      mockServer.postApi<OtpChallengeResponseV3>('/v3/otp/challenge', CHALLENGE_RESPONSE)
      mockServer.postApi<OtpResponseV3>('/v3/otp/response', INVALID_CODE_RESPONSE)
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleRequestOtpChallenge())
      await waitFor(() => expect(result.current.otpLength).toBe(8))
      act(() => result.current.handleSendOtpResponse('12345678', jest.fn()))

      await waitFor(() =>
        expect(postOtpResponseSpy).toHaveBeenCalledWith({
          mfaToken: NEW_MFA_TOKEN,
          response: '12345678',
        })
      )
    })
  })

  describe('handleSendOtpResponse', () => {
    it('should sign in with the session tokens when the code is valid', async () => {
      mockServer.postApi<OtpResponseV3>('/v3/otp/response', {
        ...INVALID_CODE_RESPONSE,
        sessionTokens: SESSION_TOKENS,
      })
      const handleInvalidResponse = jest.fn()
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleSendOtpResponse('123456', handleInvalidResponse))

      await waitFor(() => expect(mockOnSignInSuccess).toHaveBeenCalledWith(SESSION_TOKENS))

      expect(handleInvalidResponse).not.toHaveBeenCalled()
    })

    it('should notify the invalid code and expose the new attempt data', async () => {
      mockServer.postApi<OtpResponseV3>('/v3/otp/response', INVALID_CODE_RESPONSE)
      const handleInvalidResponse = jest.fn()
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleSendOtpResponse('123456', handleInvalidResponse))

      await waitFor(() => expect(handleInvalidResponse).toHaveBeenCalledTimes(1))

      expect(mockOnSignInSuccess).not.toHaveBeenCalled()
      expect(result.current.remainingAttempts).toBe(INVALID_CODE_RESPONSE.retryLeft)
      expect(result.current.canRequestOtpChallengeAt).toBe(INVALID_CODE_RESPONSE.nextEmailAt)
    })
  })

  describe('connexion funnel analytics', () => {
    it('should log a successful code entry when the code is valid', async () => {
      mockServer.postApi<OtpResponseV3>('/v3/otp/response', {
        ...INVALID_CODE_RESPONSE,
        sessionTokens: SESSION_TOKENS,
      })
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleSendOtpResponse('123456', jest.fn()))

      await waitFor(() =>
        expect(analytics.logConnexionFunnel).toHaveBeenCalledWith({
          step: '2fa_code_entry',
          attempt: 1,
          status: 'success',
        })
      )
    })

    it('should log a failed code entry with an incremented attempt for each invalid code', async () => {
      mockServer.postApi<OtpResponseV3>('/v3/otp/response', INVALID_CODE_RESPONSE)
      const handleInvalidResponse = jest.fn()
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleSendOtpResponse('123456', handleInvalidResponse))
      await waitFor(() => expect(handleInvalidResponse).toHaveBeenCalledTimes(1))
      act(() => result.current.handleSendOtpResponse('654321', handleInvalidResponse))
      await waitFor(() => expect(handleInvalidResponse).toHaveBeenCalledTimes(2))

      expect(analytics.logConnexionFunnel).toHaveBeenNthCalledWith(1, {
        step: '2fa_code_entry',
        attempt: 1,
        status: 'error',
      })
      expect(analytics.logConnexionFunnel).toHaveBeenNthCalledWith(2, {
        step: '2fa_code_entry',
        attempt: 2,
        status: 'error',
      })
    })

    it('should log a failed code entry then the suspension when the last invalid code bans the account', async () => {
      mockServer.postApi('/v3/otp/response', {
        responseOptions: { statusCode: 403, data: { banExpiration: BAN_EXPIRATION } },
      })
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleSendOtpResponse('123456', jest.fn()))

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1))

      expect(analytics.logConnexionFunnel).toHaveBeenNthCalledWith(1, {
        step: '2fa_code_entry',
        attempt: 1,
        status: 'error',
      })
      expect(analytics.logConnexionFunnel).toHaveBeenNthCalledWith(2, {
        step: 'suspension',
        attempt: 1,
      })
    })

    it('should only log the suspension when requesting a code on a banned account', async () => {
      mockServer.postApi('/v3/otp/challenge', {
        responseOptions: { statusCode: 403, data: { banExpiration: BAN_EXPIRATION } },
      })
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleRequestOtpChallenge())

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1))

      expect(analytics.logConnexionFunnel).toHaveBeenCalledTimes(1)
      expect(analytics.logConnexionFunnel).toHaveBeenCalledWith({ step: 'suspension', attempt: 1 })
    })

    it('should not log the funnel when the session has expired', async () => {
      mockServer.postApi('/v3/otp/response', { responseOptions: { statusCode: 401, data: {} } })
      const { result } = renderUseOneTimePassword()

      act(() => result.current.handleSendOtpResponse('123456', jest.fn()))

      await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1))

      expect(analytics.logConnexionFunnel).not.toHaveBeenCalled()
    })
  })

  describe.each([
    {
      handlerName: 'handleRequestOtpChallenge',
      url: '/v3/otp/challenge',
      callHandler: (hook: ReturnType<typeof useOneTimePassword>) =>
        hook.handleRequestOtpChallenge(),
    },
    {
      handlerName: 'handleSendOtpResponse',
      url: '/v3/otp/response',
      callHandler: (hook: ReturnType<typeof useOneTimePassword>) =>
        hook.handleSendOtpResponse('123456', jest.fn()),
    },
  ])('$handlerName errors', ({ url, callHandler }) => {
    it.each([401, 422])('should go back to login when the API returns %s', async (statusCode) => {
      mockServer.postApi(url, { responseOptions: { statusCode, data: {} } })
      const { result } = renderUseOneTimePassword()

      act(() => callHandler(result.current))

      await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1))
    })

    it('should navigate to the limit page when the account is banned', async () => {
      mockServer.postApi(url, {
        responseOptions: { statusCode: 403, data: { banExpiration: BAN_EXPIRATION } },
      })
      const { result } = renderUseOneTimePassword()

      act(() => callHandler(result.current))

      await waitFor(() =>
        expect(replace).toHaveBeenCalledWith('OneTimePasswordLimit', {
          banExpirationTimestamp: BAN_EXPIRATION,
        })
      )

      expect(mockGoBack).not.toHaveBeenCalled()
    })

    it.each`
      statusCode         | message
      ${'network-error'} | ${'Erreur réseau. Tu peux réessayer une fois la connexion réétablie'}
      ${429}             | ${'Nombre de tentatives dépassé. Réessaye dans 1 minute'}
      ${500}             | ${'Un problème est survenu, réessaie plus tard.'}
      ${403}             | ${'Un problème est survenu, réessaie plus tard.'}
    `(
      'should display "$message" when the API returns $statusCode',
      async ({ statusCode, message }) => {
        mockServer.postApi(url, { responseOptions: { statusCode, data: {} } })
        const { result } = renderUseOneTimePassword()

        act(() => callHandler(result.current))

        await waitFor(() => expect(mockSetErrorMessage).toHaveBeenCalledWith(message))

        expect(mockGoBack).not.toHaveBeenCalled()
        expect(replace).not.toHaveBeenCalled()
      }
    )
  })
})
