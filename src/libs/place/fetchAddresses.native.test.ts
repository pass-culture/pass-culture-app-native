import { eventMonitoring } from 'libs/monitoring/services'
import { mockServer } from 'tests/mswServer'

import { fetchAddresses } from './fetchAddresses'

describe('fetchAddresses', () => {
  it('should return no addresses without reporting a network failure', async () => {
    mockServer.universalGet('https://data.geopf.fr/geocodage/search', {
      responseOptions: { statusCode: 'network-error' },
    })

    const addresses = await fetchAddresses({ query: 'Opéra' })

    expect(addresses).toEqual([])
    expect(eventMonitoring.captureException).not.toHaveBeenCalled()
  })
})
