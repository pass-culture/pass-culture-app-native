import { APIRequestContext, APIResponse, Page } from '@playwright/test'

const getE2eCredentials = () => {
  const baseUrl = process.env.E2E_API_BASE_URL ?? ''
  const apiKey = process.env.E2E_API_KEY ?? ''
  if (!baseUrl || !apiKey) {
    throw new Error(
      'E2E_API_BASE_URL / E2E_API_KEY are not set — copy them into e2e/web/.env.secret (see e2e/web/README.md).'
    )
  }
  return { baseUrl, apiKey }
}

type GeneratedUser = {
  userId: number
  email: string
  confirmationPath: string
}

export const generateBeneficiaryUser = async (
  request: APIRequestContext
): Promise<GeneratedUser> => {
  const { baseUrl, apiKey } = getE2eCredentials()
  const response = await request.post(`${baseUrl}/account`, {
    headers: { 'x-api-key': apiKey },
    data: { id_provider: 'UBBLE', step: 'BENEFICIARY', age: 18 },
  })
  if (!response.ok()) {
    throw new Error(`generateBeneficiaryUser failed: ${response.status()} ${await response.text()}`)
  }
  const body = await response.json()
  const confirmationPath =
    `/signup-confirmation?email=${encodeURIComponent(body.email)}` +
    `&expiration_timestamp=${body.expiration_timestamp}&token=${body.access_token}`
  return { userId: body.id, email: body.email, confirmationPath }
}

type GeneratedOffer = {
  id: number
  name: string
}

const generateOffer = async (
  request: APIRequestContext,
  overrides: { name: string; subcategoryId: string }
): Promise<GeneratedOffer> => {
  const { baseUrl, apiKey } = getE2eCredentials()
  const response = await request.post(`${baseUrl}/offer`, {
    headers: { 'x-api-key': apiKey },
    data: {
      name: overrides.name,
      price: 10,
      subcategory_id: overrides.subcategoryId,
      is_duo: false,
      timezone: 'Europe/Paris',
    },
  })
  if (!response.ok()) {
    throw new Error(`generateOffer failed: ${response.status()} ${await response.text()}`)
  }
  const body = await response.json()
  return { id: body.id, name: body.name }
}

export const generateCinemaOffer = (request: APIRequestContext): Promise<GeneratedOffer> =>
  generateOffer(request, {
    name: `E2E web - séance cinéma ${Date.now()}`,
    subcategoryId: 'SEANCE_CINE',
  })

export const deactivateOffer = async (
  request: APIRequestContext,
  offerId: number
): Promise<void> => {
  const { baseUrl, apiKey } = getE2eCredentials()
  await request.post(`${baseUrl}/offer/${offerId}/deactivate`, {
    headers: { 'x-api-key': apiKey },
  })
}

// Redirige la demande de code de l'app vers la route E2E, qui rend le code dans sa réponse au lieu de l'envoyer par mail.
// Le jeton est à usage unique : la demande d'origine ne doit donc pas partir aussi.
export const interceptOneTimePassword = async (page: Page): Promise<() => Promise<string>> => {
  const { baseUrl, apiKey } = getE2eCredentials()
  let onChallengeResponse: (response: APIResponse) => void
  const challengeResponse = new Promise<APIResponse>((resolve) => (onChallengeResponse = resolve))

  await page.route('**/native/v3/otp/challenge', async (route) => {
    const response = await page.request.post(`${baseUrl}/otp/challenge`, {
      headers: { 'x-api-key': apiKey },
      data: route.request().postDataJSON(),
    })
    await route.fulfill({ response })
    onChallengeResponse(response)
  })

  return async () => {
    const response = await challengeResponse
    if (!response.ok()) throw new Error(`interceptOneTimePassword failed: ${response.status()}`)
    return (await response.json()).otp
  }
}
