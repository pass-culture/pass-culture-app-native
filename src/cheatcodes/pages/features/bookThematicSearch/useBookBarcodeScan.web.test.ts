import { useNavigation } from '@react-navigation/native'
import { request } from 'react-native-permissions'

import { useBookBarcodeScan } from 'cheatcodes/pages/features/bookThematicSearch/useBookBarcodeScan'
import { act, renderHook } from 'tests/utils/web'
import * as snackBarStoreModule from 'ui/designSystem/Snackbar/snackBar.store'

jest.mock('@react-navigation/native')
jest.mock('features/profile/helpers/useIsUserUnderage')

jest.mocked(useNavigation).mockReturnValue({ navigate: jest.fn() })

const mockRequest = jest.mocked(request)
const mockShowErrorSnackBar = jest.spyOn(snackBarStoreModule, 'showErrorSnackBar')

describe('useBookBarcodeScan', () => {
  it('should show a snackbar instead of opening the scanner', async () => {
    const { result } = renderHook(useBookBarcodeScan)

    await act(() => result.current.openScanner())

    expect(mockRequest).not.toHaveBeenCalled()
    expect(result.current.isScannerVisible).toBe(false)
    expect(mockShowErrorSnackBar).toHaveBeenCalledWith(
      'Le scan de code-barres est disponible sur l’application mobile.'
    )
  })
})
