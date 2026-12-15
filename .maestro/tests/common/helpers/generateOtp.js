// À appeler après signinV3.js : la route E2E renvoie le code OTP dans sa réponse au lieu de l'envoyer par mail.
// Elle consomme le jeton reçu et en renvoie un nouveau, d'où la mise à jour du deeplink.
const response = http.post(`${MAESTRO_E2E_BASE_URL}/otp/challenge`, {
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': `${MAESTRO_E2E_API_KEY}`,
  },
  body: JSON.stringify({ mfaToken: output.mfaToken }),
})

if (response.status !== 200) {
  throw new Error(`Failed to generate OTP: ${response.status} - ${response.body}`)
}

const challenge = json(response.body)

output.otp = challenge.otp
output.mfaToken = challenge.mfaToken
output.otpDeeplink = `passculturestaging://connexion-avec-code-unique?mfaToken=${encodeURIComponent(output.mfaToken)}`
