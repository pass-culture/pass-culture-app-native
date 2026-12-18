const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const MONTHS = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre',
]

const response = http.post(`${MAESTRO_E2E_BASE_URL}/offer`, {
    headers: {
        'Content-Type': 'application/json',
        'x-api-key': `${MAESTRO_E2E_API_KEY}`,
    },
    body: JSON.stringify({
        name: `E2E mobile ${subcategory_id} ${Date.now()}-${(output.offers || []).length + 1}`,
        price: Number(price),
        subcategory_id,
        is_duo: `${is_duo}` === 'true',
        timezone: 'Europe/Paris',
    }),
})

if (response.status !== 200) {
    throw new Error(`Failed to generate offer: ${response.status} - ${response.body}`)
}

const offerData = json(response.body)

output.offerId = offerData.id
output.offerName = offerData.name
output.offerVenueId = offerData.venueId

const offerPath = `offre/${offerData.id}`
const offerVenuePath = `lieu/${offerData.venueId}`

output.offerDeeplink = `passculturestaging://${offerPath}`
output.offerVenueDeeplink = `passculturestaging://${offerVenuePath}`

output.offers = (output.offers || []).concat([
    { id: offerData.id, name: offerData.name, deeplink: output.offerDeeplink },
])

output.offerScreeningDays = [0, 1, 2, 3, 6, 7, 8, 9, 13].map((delta) => {
    const date = new Date(new Date().toLocaleString('en-US', { timeZone: offerData.timezone }))
    date.setDate(date.getDate() + delta)
    return `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`
})
output.offerScreeningDay = output.offerScreeningDays[3]
