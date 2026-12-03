import { useGetVenuesData } from 'features/home/api/useGetVenuesData'
import {
  defaultLocationState,
  locationActions,
  useLocationV2,
} from 'libs/locationV2/location.store'
import { act, renderHook, waitFor } from 'tests/utils'

const mockRefetch = jest.fn(() => Promise.resolve({}))

jest.mock('../queries/useVenuesQuery', () => ({
  useVenuesQuery: jest.fn(() => ({ refetch: mockRefetch })),
}))

describe('useGetVenuesData', () => {
  beforeEach(() => {
    useLocationV2.setState(defaultLocationState)
    mockRefetch.mockClear()
  })

  it('refetches venue modules when the user location changes', async () => {
    renderHook(() => useGetVenuesData([]))

    await waitFor(() => expect(mockRefetch).toHaveBeenCalledTimes(1))

    act(() => {
      locationActions.setGeolocPosition({ latitude: 48.8566, longitude: 2.3522 })
    })

    await waitFor(() => expect(mockRefetch).toHaveBeenCalledTimes(2))
  })
})
