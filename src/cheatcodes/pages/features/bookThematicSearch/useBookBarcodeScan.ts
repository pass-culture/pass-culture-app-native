import { useNavigation } from '@react-navigation/native'
import { useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { check, PERMISSIONS, request, RESULTS } from 'react-native-permissions'

import { UseNavigationType } from 'features/navigation/navigators/RootNavigator/types'
import { useIsUserUnderage } from 'features/profile/helpers/useIsUserUnderage'
import { fetchOffersByEan } from 'libs/algolia/fetchAlgolia/fetchOffersByEan'
import { useAppStateChange } from 'libs/appState'
import { useUserLocation } from 'libs/location/location.store'
import { Offer } from 'shared/offer/types'
import { showErrorSnackBar } from 'ui/designSystem/Snackbar/snackBar.store'

const CAMERA_PERMISSION =
  Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA

const BOOK_NOT_FOUND_MESSAGE = 'Aucun livre n’a été trouvé pour ce code-barres.'
const SEARCH_FAILED_MESSAGE = 'La recherche du livre a échoué. Réessaie plus tard.'
const SCANNER_FAILED_MESSAGE = 'Le scan du code-barres a échoué. Réessaie plus tard.'

export const useBookBarcodeScan = () => {
  const { navigate } = useNavigation<UseNavigationType>()
  const userLocation = useUserLocation()
  const isUserUnderage = useIsUserUnderage()
  const lastRequestId = useRef(0)
  const pendingErrorMessage = useRef<string | null>(null)
  const [isScannerVisible, setIsScannerVisible] = useState(false)
  const [isPermissionModalVisible, setIsPermissionModalVisible] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [errorVersion, setErrorVersion] = useState(0)
  const isPermissionModalVisibleRef = useRef(false)
  isPermissionModalVisibleRef.current = isPermissionModalVisible

  useEffect(
    function showScanErrorOnceScannerIsClosed() {
      // The app snackbar renders under the camera modal, so it is shown once the scanner is closed.
      if (isScannerVisible || pendingErrorMessage.current === null) return
      const message = pendingErrorMessage.current
      pendingErrorMessage.current = null
      showErrorSnackBar(message)
    },
    [errorVersion, isScannerVisible]
  )

  useAppStateChange(
    async function openScannerWhenReturningFromCameraSettings() {
      if (!isPermissionModalVisibleRef.current) return

      const status = await check(CAMERA_PERMISSION)
      if (!isPermissionModalVisibleRef.current || status !== RESULTS.GRANTED) return

      setIsPermissionModalVisible(false)
      setIsScannerVisible(true)
    },
    undefined,
    [isPermissionModalVisible]
  )

  const openScanner = async () => {
    if (Platform.OS === 'web') {
      showErrorSnackBar('Le scan de code-barres est disponible sur l’application mobile.')
      return
    }

    const status = await request(CAMERA_PERMISSION)
    if (status === RESULTS.GRANTED) {
      setIsPermissionModalVisible(false)
      setIsScannerVisible(true)
      return
    }

    // Android stops showing the system dialog after two refusals, iOS after one.
    // The permission can then only be granted from the device settings.
    if (status === RESULTS.BLOCKED) {
      setIsPermissionModalVisible(true)
      return
    }

    showErrorSnackBar('Autorise l’accès à l’appareil photo pour scanner un code-barres.')
  }

  const closePermissionModal = () => {
    setIsPermissionModalVisible(false)
  }

  const closeScanner = () => {
    lastRequestId.current += 1
    setIsScannerVisible(false)
    setIsSearching(false)
  }

  const closeScannerWithError = (message: string) => {
    pendingErrorMessage.current = message
    setIsSearching(false)
    setIsScannerVisible(false)
    setErrorVersion((version) => version + 1)
  }

  const onScannerError = () => {
    lastRequestId.current += 1
    closeScannerWithError(SCANNER_FAILED_MESSAGE)
  }

  const onBarcodeScanned = async (ean: string) => {
    const requestId = ++lastRequestId.current
    setIsSearching(true)

    let offer: Offer | undefined
    try {
      const [fetchedOffer] = await fetchOffersByEan({
        eanList: [ean],
        userLocation,
        isUserUnderage,
      })
      offer = fetchedOffer
    } catch {
      if (requestId !== lastRequestId.current) return
      closeScannerWithError(SEARCH_FAILED_MESSAGE)
      return
    }

    if (requestId !== lastRequestId.current) return

    if (offer === undefined) {
      closeScannerWithError(BOOK_NOT_FOUND_MESSAGE)
      return
    }

    setIsSearching(false)
    setIsScannerVisible(false)
    navigate('Offer', { id: Number(offer.objectID) })
  }

  return {
    isScannerVisible,
    isPermissionModalVisible,
    isSearching,
    openScanner,
    closePermissionModal,
    closeScanner,
    onScannerError,
    onBarcodeScanned,
  }
}
