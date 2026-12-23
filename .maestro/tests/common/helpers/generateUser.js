const response = http.post(`${MAESTRO_E2E_BASE_URL}/account`, {
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': `${MAESTRO_E2E_API_KEY}`,
  },
  body: JSON.stringify({ id_provider, step, age, credit, birth_date, date_created }),
})

if (response.status !== 200) {
  throw new Error(`Failed to generate user: ${response.status} - ${response.body}`)
}

const userData = json(response.body)

output.userId = userData.id

const email = userData.email
const token = userData.access_token
const exp = userData.expiration_timestamp

const path = `signup-confirmation?email=${email}&expiration_timestamp=${exp}&token=${token}`

output.deeplink = `passculturestaging://${path}`

output.userEmail = email
