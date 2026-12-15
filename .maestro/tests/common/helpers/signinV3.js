// Passe la première étape de la connexion (e-mail + mot de passe) : le back renvoie le jeton qui ouvre l'étape du code OTP.
const apiBaseUrl = `${MAESTRO_E2E_BASE_URL}`.replace(/\/e2e\/?$/, '')

const response = http.post(`${apiBaseUrl}/native/v3/signin`, {
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    identifier: email,
    password: `${MAESTRO_PASSWORD}`,
    deviceInfo: { deviceId: 'maestro-e2e', os: 'Maestro', source: 'E2E' },
  }),
})

if (response.status !== 200) {
  throw new Error(`Failed to sign in: ${response.status} - ${response.body}`)
}

output.mfaToken = json(response.body).availableMfas[0].mfaToken
output.otpDeeplink = `passculturestaging://connexion-avec-code-unique?mfaToken=${encodeURIComponent(output.mfaToken)}`
