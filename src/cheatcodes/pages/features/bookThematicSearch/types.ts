export type BookBarcodeScannerProps = {
  visible: boolean
  isSearching: boolean
  onClose: () => void
  onError: () => void
  onBarcodeScanned: (ean: string) => void
}
