import { eventMonitoring } from 'libs/monitoring/services'
import { mockServer } from 'tests/mswServer'

import { fetchPlaces } from './fetchPlaces'

describe('fetchPlaces', () => {
  it('should return no places without reporting a network failure', async () => {
    mockServer.universalGet('https://data.geopf.fr/geocodage/search', {
      responseOptions: { statusCode: 'network-error' },
    })

    const places = await fetchPlaces({ query: 'Opéra' })

    expect(places).toEqual([])
    expect(eventMonitoring.captureException).not.toHaveBeenCalled()
  })
})
