import React, { useState } from 'react'
import styled from 'styled-components/native'

import { CheatcodesTemplateScreen } from 'cheatcodes/components/CheatcodesTemplateScreen'
import { BookBarcodePermissionModal } from 'cheatcodes/pages/features/bookThematicSearch/BookBarcodePermissionModal'
import { BookBarcodeScanner } from 'cheatcodes/pages/features/bookThematicSearch/BookBarcodeScanner'
import { Scan } from 'cheatcodes/pages/features/bookThematicSearch/Scan'
import { useBookBarcodeScan } from 'cheatcodes/pages/features/bookThematicSearch/useBookBarcodeScan'
import { Button } from 'ui/designSystem/Button/Button'
import { SearchInput } from 'ui/designSystem/SearchInput/SearchInput'

export const CheatcodesScreenBookThematicSearch = (): React.JSX.Element => {
  const [query, setQuery] = useState('')
  const {
    isScannerVisible,
    isPermissionModalVisible,
    isSearching,
    openScanner,
    closePermissionModal,
    closeScanner,
    onScannerError,
    onBarcodeScanned,
  } = useBookBarcodeScan()

  return (
    <CheatcodesTemplateScreen title="Livres" flexDirection="column">
      <SearchBarContainer>
        <SearchInputContainer>
          <SearchInput label="Rechercher un livre" value={query} onChangeText={setQuery} />
        </SearchInputContainer>
        <Button
          iconButton
          variant="secondary"
          color="neutral"
          icon={Scan}
          accessibilityLabel="Scanner le code-barres d’un livre"
          onPress={openScanner}
        />
      </SearchBarContainer>
      <BookBarcodeScanner
        visible={isScannerVisible}
        isSearching={isSearching}
        onClose={closeScanner}
        onError={onScannerError}
        onBarcodeScanned={onBarcodeScanned}
      />
      <BookBarcodePermissionModal
        visible={isPermissionModalVisible}
        onClose={closePermissionModal}
      />
    </CheatcodesTemplateScreen>
  )
}

const SearchBarContainer = styled.View(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'flex-end',
  gap: theme.designSystem.size.spacing.s,
}))

const SearchInputContainer = styled.View({
  flex: 1,
})
