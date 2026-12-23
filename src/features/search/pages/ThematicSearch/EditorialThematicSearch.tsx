import React, { FunctionComponent, useCallback, useEffect, useRef, useState } from 'react'
import { Platform, View } from 'react-native'
import styled from 'styled-components/native'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { useGetHomepageById } from 'features/home/api/useHomepageData'
import { ThematicContent } from 'features/home/components/ThematicContent'
import { ScreenOrigin } from 'features/location/enums'
import { getSearchHookConfig } from 'features/navigation/navigators/SearchStackNavigator/getSearchHookConfig'
import { useGoBack } from 'features/navigation/useGoBack'
import { useSearch } from 'features/search/context/SearchWrapper'
import { ThematicSearchOverlay } from 'features/search/pages/ThematicSearch/ThematicSearchOverlay'
import { ScreenPerformance } from 'performance/ScreenPerformance'

const isHTMLElement = (node: unknown): node is HTMLElement =>
  typeof HTMLElement !== 'undefined' && node instanceof HTMLElement

type Props = {
  homeId: string
  offerCategories: SearchGroupNameEnumv2[]
}

export const EditorialThematicSearch: FunctionComponent<Props> = ({ homeId, offerCategories }) => {
  const { goBack } = useGoBack(...getSearchHookConfig('SearchLanding'))
  const homepage = useGetHomepageById(homeId)
  const { isFocusOnSuggestions, showSuggestions, hideSuggestions } = useSearch()
  const pageRef = useRef<View>(null)
  const searchButtonRef = useRef<View>(null)
  // The focus goes back to the search button only when the user closes the search himself (back
  // button, Escape, Tab out of an empty search), not when he leaves the page
  const shouldFocusSearchButtonRef = useRef(false)
  // The search stays displayed while its closing animation plays
  const [isSearchDisplayed, setIsSearchDisplayed] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  const openSearch = useCallback(() => {
    shouldFocusSearchButtonRef.current = false
    setIsSearchDisplayed(true)
    setIsSearchOpen(true)
    showSuggestions()
  }, [showSuggestions])

  const closeSearch = useCallback(() => setIsSearchOpen(false), [])

  const closeSearchFromOverlay = useCallback(() => {
    shouldFocusSearchButtonRef.current = true
    closeSearch()
  }, [closeSearch])

  const onSearchClosed = useCallback(() => {
    setIsSearchDisplayed(false)
    hideSuggestions()
    if (!shouldFocusSearchButtonRef.current) return
    shouldFocusSearchButtonRef.current = false
    if (Platform.OS !== 'web') return
    const searchButton = searchButtonRef.current
    if (isHTMLElement(searchButton)) searchButton.querySelector('button')?.focus()
  }, [hideSuggestions])

  // The page under the open search can be neither focused nor pressed (web)
  useEffect(
    function makePageInertWhileSearchIsOpen() {
      const page = pageRef.current
      if (Platform.OS !== 'web' || !isHTMLElement(page)) return
      if (isSearchOpen) page.setAttribute('inert', '')
      else page.removeAttribute('inert')
    },
    [isSearchOpen]
  )

  // Leaving the suggestions (search submitted, suggestion pressed...) closes the search
  useEffect(
    function closeSearchWhenLeavingSuggestions() {
      if (isSearchOpen && !isFocusOnSuggestions) closeSearch()
    },
    [isSearchOpen, isFocusOnSuggestions, closeSearch]
  )

  return (
    <Container>
      {/* The page stays mounted under the search to keep its scroll position */}
      <Container ref={pageRef} aria-hidden={isSearchOpen}>
        <ThematicContent
          homepage={homepage}
          onBackPress={goBack}
          onSearchPress={openSearch}
          searchButtonRef={searchButtonRef}
          locationScreenOrigin={ScreenOrigin.SEARCH}
          trackingOrigin="search"
          screenPerformance={ScreenPerformance.THEMATIC_SEARCH}
          // the Search tab already renders the main landmark
          isInsideMainLandmark
        />
      </Container>
      {isSearchDisplayed ? (
        <ThematicSearchOverlay
          isOpen={isSearchOpen}
          searchButtonRef={searchButtonRef}
          offerCategories={offerCategories}
          onOpen={openSearch}
          onClose={closeSearchFromOverlay}
          onClosed={onSearchClosed}
        />
      ) : null}
    </Container>
  )
}

const Container = styled.View({ flex: 1 })
