const offerIds = output.offers ? output.offers.map((offer) => offer.id) : [output.offerId]
const errors = []

offerIds.forEach((offerId) => {
    const response = http.post(`${MAESTRO_E2E_BASE_URL}/offer/${offerId}/deactivate`, {
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': `${MAESTRO_E2E_API_KEY}`,
        },
        body: JSON.stringify({}),
    })

    if (response.status !== 200) {
        errors.push(`${offerId}: ${response.status} - ${response.body}`)
    }
})

if (errors.length > 0) {
    throw new Error(`Failed to deactivate offer(s): ${errors.join(', ')}`)
}
