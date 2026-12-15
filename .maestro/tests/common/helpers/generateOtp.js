// Passe la première étape de la connexion (e-mail + mot de passe), puis demande le code OTP à la route E2E du back,
// qui le renvoie dans sa réponse au lieu de l'envoyer par mail.
const apiBaseUrl = `${MAESTRO_E2E_BASE_URL}`.replace(/\/e2e\/?$/, '')
const jsonHeaders = { 'Content-Type': 'application/json' }

const postOrThrow = (step, url, headers, body) => {
  const response = http.post(url, { headers, body: JSON.stringify(body) })
  if (response.status !== 200) {
    throw new Error(`${step} failed: ${response.status} - ${response.body}`)
  }
  return json(response.body)
}

const signin = postOrThrow('Signin v3', `${apiBaseUrl}/native/v3/signin`, jsonHeaders, {
  identifier: email,
  password: `${MAESTRO_PASSWORD}`,
  deviceInfo: { deviceId: 'maestro-e2e', os: 'Maestro', source: 'E2E' },
})

const challenge = postOrThrow(
  'E2E OTP challenge',
  `${MAESTRO_E2E_BASE_URL}/otp/challenge`,
  { 'Content-Type': 'application/json', 'x-api-key': `${MAESTRO_E2E_API_KEY}` },
  { mfaToken: signin.availableMfas[0].mfaToken }
)

output.otp = challenge.otp
output.otpDeeplink = `passculturestaging://connexion-avec-code-unique?mfaToken=${encodeURIComponent(challenge.mfaToken)}`
