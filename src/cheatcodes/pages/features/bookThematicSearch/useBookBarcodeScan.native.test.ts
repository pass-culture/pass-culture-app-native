import { useNavigation } from '@react-navigation/native'
import { AppState, AppStateStatus } from 'react-native'
import { check, request, RESULTS } from 'react-native-permissions'

import { useBookBarcodeScan } from 'cheatcodes/pages/features/bookThematicSearch/useBookBarcodeScan'
import { fetchOffersByEan } from 'libs/algolia/fetchAlgolia/fetchOffersByEan'
import { Offer } from 'shared/offer/types'
import { act, renderHook } from 'tests/utils'
import * as snackBarStoreModule from 'ui/designSystem/Snackbar/snackBar.store'

jest.mock('@react-navigation/native')
jest.mock('features/profile/helpers/useIsUserUnderage')
jest.mock('libs/algolia/fetchAlgolia/fetchOffersByEan')

const mockNavigate = jest.fn()
jest.mocked(useNavigation).mockReturnValue({ navigate: mockNavigate })

const mockRequest = jest.mocked(request)
const mockCheck = jest.mocked(check)
const mockFetchOffersByEan = jest.mocked(fetchOffersByEan)
const mockShowErrorSnackBar = jest.spyOn(snackBarStoreModule, 'showErrorSnackBar')

const EAN = '9782070612758'
const appStateListeners = new Set<(status: AppStateStatus) => void>()

const returnToTheApp = async () => {
  await act(async () => {
    appStateListeners.forEach((listener) => listener('background'))
    appStateListeners.forEach((listener) => listener('active'))
  })
}

describe('useBookBarcodeScan', () => {
  beforeEach(() => {
    appStateListeners.clear()
    AppState.currentState = 'active'
    jest.spyOn(AppState, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'change') {
        appStateListeners.add(handler as (status: AppStateStatus) => void)
      }
      return {
        remove: () => {
          appStateListeners.delete(handler as (status: AppStateStatus) => void)
        },
      }
    })
  })

  afterEach(() => {
    jest.mocked(AppState.addEventListener).mockRestore()
  })

  it('should open the scanner when camera permission is granted', async () => {
    mockRequest.mockResolvedValueOnce(RESULTS.GRANTED)
    const { result } = renderHook(useBookBarcodeScan)

    await act(() => result.current.openScanner())

    expect(result.current.isScannerVisible).toBe(true)
  })

  it('should not open the scanner when camera permission is denied', async () => {
    mockRequest.mockResolvedValueOnce(RESULTS.DENIED)
    const { result } = renderHook(useBookBarcodeScan)

    await act(() => result.current.openScanner())

    expect(result.current.isScannerVisible).toBe(false)
    expect(result.current.isPermissionModalVisible).toBe(false)
    expect(mockShowErrorSnackBar).toHaveBeenCalledWith(
      'Autorise l’accès à l’appareil photo pour scanner un code-barres.'
    )
  })

  it('should show the permission modal when the camera permission is blocked', async () => {
    mockRequest.mockResolvedValueOnce(RESULTS.BLOCKED)
    const { result } = renderHook(useBookBarcodeScan)

    await act(() => result.current.openScanner())

    expect(result.current.isScannerVisible).toBe(false)
    expect(result.current.isPermissionModalVisible).toBe(true)
    expect(mockShowErrorSnackBar).not.toHaveBeenCalled()
  })

  it('should close the permission modal', async () => {
    mockRequest.mockResolvedValueOnce(RESULTS.BLOCKED)
    const { result } = renderHook(useBookBarcodeScan)
    await act(() => result.current.openScanner())

    act(() => result.current.closePermissionModal())

    expect(result.current.isPermissionModalVisible).toBe(false)
  })

  it('should open the scanner when the camera is allowed from settings', async () => {
    mockRequest.mockResolvedValueOnce(RESULTS.BLOCKED)
    mockCheck.mockResolvedValueOnce(RESULTS.GRANTED)
    const { result } = renderHook(useBookBarcodeScan)
    await act(() => result.current.openScanner())

    await returnToTheApp()

    expect(result.current.isPermissionModalVisible).toBe(false)
    expect(result.current.isScannerVisible).toBe(true)
  })

  it('should keep the permission modal open when the camera stays blocked in settings', async () => {
    mockRequest.mockResolvedValueOnce(RESULTS.BLOCKED)
    mockCheck.mockResolvedValueOnce(RESULTS.DENIED)
    const { result } = renderHook(useBookBarcodeScan)
    await act(() => result.current.openScanner())

    await returnToTheApp()

    expect(result.current.isPermissionModalVisible).toBe(true)
    expect(result.current.isScannerVisible).toBe(false)
  })

  it('should close the scanner and show a snackbar on scanner error', async () => {
    mockRequest.mockResolvedValueOnce(RESULTS.GRANTED)
    const { result } = renderHook(useBookBarcodeScan)
    await act(() => result.current.openScanner())

    act(() => result.current.onScannerError())

    expect(result.current.isScannerVisible).toBe(false)
    expect(mockShowErrorSnackBar).toHaveBeenCalledWith(
      'Le scan du code-barres a échoué. Réessaie plus tard.'
    )
  })

  it('should keep the scanner open while the offer search is in progress', async () => {
    let resolveSearch: (offers: Offer[]) => void
    mockFetchOffersByEan.mockReturnValueOnce(
      new Promise<Offer[]>((resolve) => {
        resolveSearch = resolve
      })
    )
    mockRequest.mockResolvedValueOnce(RESULTS.GRANTED)
    const { result } = renderHook(useBookBarcodeScan)
    await act(() => result.current.openScanner())

    let search: Promise<void> = Promise.resolve()
    act(() => {
      search = result.current.onBarcodeScanned(EAN)
    })

    expect(result.current.isScannerVisible).toBe(true)
    expect(result.current.isSearching).toBe(true)
    expect(mockShowErrorSnackBar).not.toHaveBeenCalled()

    await act(async () => {
      resolveSearch([])
      await search
    })

    expect(result.current.isScannerVisible).toBe(false)
    expect(result.current.isSearching).toBe(false)
    expect(mockShowErrorSnackBar).toHaveBeenCalledWith(
      'Aucun livre n’a été trouvé pour ce code-barres.'
    )
  })

  it('should ignore the search result when the scanner is closed before it ends', async () => {
    let resolveSearch: (offers: Offer[]) => void
    mockFetchOffersByEan.mockReturnValueOnce(
      new Promise<Offer[]>((resolve) => {
        resolveSearch = resolve
      })
    )
    mockRequest.mockResolvedValueOnce(RESULTS.GRANTED)
    const { result } = renderHook(useBookBarcodeScan)
    await act(() => result.current.openScanner())

    let search: Promise<void> = Promise.resolve()
    act(() => {
      search = result.current.onBarcodeScanned(EAN)
    })
    act(() => result.current.closeScanner())

    await act(async () => {
      resolveSearch([{ objectID: '123' } as Offer])
      await search
    })

    expect(mockNavigate).not.toHaveBeenCalled()
    expect(mockShowErrorSnackBar).not.toHaveBeenCalled()
    expect(result.current.isSearching).toBe(false)
    expect(result.current.isScannerVisible).toBe(false)
  })

  it('should navigate to the offer matching the scanned barcode', async () => {
    mockRequest.mockResolvedValueOnce(RESULTS.GRANTED)
    mockFetchOffersByEan.mockResolvedValueOnce([{ objectID: '123' } as Offer])
    const { result } = renderHook(useBookBarcodeScan)
    await act(() => result.current.openScanner())

    await act(() => result.current.onBarcodeScanned(EAN))

    expect(mockFetchOffersByEan).toHaveBeenCalledWith(expect.objectContaining({ eanList: [EAN] }))
    expect(mockNavigate).toHaveBeenCalledWith('Offer', { id: 123 })
    expect(result.current.isScannerVisible).toBe(false)
    expect(result.current.isSearching).toBe(false)
  })

  it('should show a snackbar when no offer matches the scanned barcode', async () => {
    mockFetchOffersByEan.mockResolvedValueOnce([])
    const { result } = renderHook(useBookBarcodeScan)

    await act(() => result.current.onBarcodeScanned(EAN))

    expect(mockNavigate).not.toHaveBeenCalled()
    expect(mockShowErrorSnackBar).toHaveBeenCalledWith(
      'Aucun livre n’a été trouvé pour ce code-barres.'
    )
  })

  it('should show a snackbar when the offer search fails', async () => {
    mockFetchOffersByEan.mockRejectedValueOnce(new Error('Algolia error'))
    const { result } = renderHook(useBookBarcodeScan)

    await act(() => result.current.onBarcodeScanned(EAN))

    expect(mockNavigate).not.toHaveBeenCalled()
    expect(result.current.isSearching).toBe(false)
    expect(mockShowErrorSnackBar).toHaveBeenCalledWith(
      'La recherche du livre a échoué. Réessaie plus tard.'
    )
  })
})
