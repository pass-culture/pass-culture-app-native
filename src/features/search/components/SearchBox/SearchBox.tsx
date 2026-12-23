import { useRoute } from '@react-navigation/native'
import { debounce } from 'lodash'
import React, {
  Ref,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import { useSearchBox, UseSearchBoxProps } from 'react-instantsearch-core'
import {
  Keyboard,
  NativeSyntheticEvent,
  Platform,
  TextInput as RNTextInput,
  TextInputSubmitEditingEventData,
  View,
} from 'react-native'
import styled, { useTheme } from 'styled-components/native'
import { v4 as uuidv4 } from 'uuid'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { defaultDisabilitiesProperties } from 'features/accessibility/context/AccessibilityFiltersWrapper'
import { initialSearchState } from 'features/search/context/reducer'
import { useSearch } from 'features/search/context/SearchWrapper'
import { useHideSuggestionsAndFocus } from 'features/search/helpers/useHideSuggestionsAndFocus'
import { useNavigateToSearch } from 'features/search/helpers/useNavigateToSearch/useNavigateToSearch'
import { useSearchSuggestionsAccessibility } from 'features/search/helpers/useSearchSuggestionsAccessibility'
import {
  getSearchSuggestionsBackButtonId,
  getSearchSuggestionsSearchBoxId,
  useSearchSuggestionsCombobox,
} from 'features/search/helpers/useSearchSuggestionsCombobox'
import { useSearchSuggestionsFocusLoop } from 'features/search/helpers/useSearchSuggestionsFocusLoop'
import { CreateHistoryItem, SearchState, SearchView } from 'features/search/types'
import { analytics } from 'libs/analytics/provider'
import Animated, { LinearTransition } from 'libs/react-native-reanimated'
import { useAppEnableAutocomplete } from 'queries/settings/useSettings'
import { HiddenAccessibleText } from 'ui/components/HiddenAccessibleText'
import { Button } from 'ui/designSystem/Button/Button'
import { SearchInput } from 'ui/designSystem/SearchInput/SearchInput'
import { showErrorSnackBar } from 'ui/designSystem/Snackbar/snackBar.store'
import { ArrowPrevious } from 'ui/svg/icons/ArrowPrevious'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

const SEARCH_DEBOUNCE_MS = 500
const SEARCH_INPUT_HINT =
  'Indique le nom d’une offre, d’un artiste ou d’un lieu puis lance la recherche à l’aide de la touche ”Entrée”'
const SUGGESTIONS_KEYBOARD_HINT =
  'Lorsque des suggestions sont proposées, utilise les flèches haut et bas pour les parcourir et la touche ”Entrée” pour en sélectionner une.'

type Props = UseSearchBoxProps & {
  suggestionsId?: string
  addSearchHistory: (item: CreateHistoryItem) => void
  searchInHistory: (search: string) => void
  accessibleHiddenTitle?: string
  offerCategories?: SearchGroupNameEnumv2[]
  // Element focused when leaving the suggestions with "Revenir en arrière" (web)
  contentTargetId?: string
  inputRef?: Ref<RNTextInput | null>
  inputContainerRef?: Ref<View>
  onCloseSuggestions?: VoidFunction
  onTabOutOfSuggestions?: VoidFunction
}

const BOOK_KEYWORD_PATTERN = /\bLIVRES?\b$/i
const CINEMA_KEYWORD_PATTERN = /\bCIN[ÉE]MA?S?\b$/i

export const SearchBox: React.FunctionComponent<Props> = ({
  accessibleHiddenTitle,
  suggestionsId,
  addSearchHistory,
  searchInHistory,
  offerCategories,
  contentTargetId,
  inputRef: externalInputRef,
  inputContainerRef,
  onCloseSuggestions,
  onTabOutOfSuggestions,
  ...props
}) => {
  const accessibilityDescribedBy = useId()
  const suggestionsAccessibility = useSearchSuggestionsAccessibility(suggestionsId)
  const { isDesktopViewport } = useTheme()
  const { searchState, dispatch, isFocusOnSuggestions, hideSuggestions, showSuggestions } =
    useSearch()
  const [displayedQuery, setDisplayedQuery] = useState<string>(searchState.query)
  const inputRef = useRef<RNTextInput | null>(null)
  useImperativeHandle<RNTextInput | null, RNTextInput | null>(
    externalInputRef,
    () => inputRef.current,
    []
  )
  useSearchSuggestionsFocusLoop({ suggestionsId, isOpen: isFocusOnSuggestions })
  const route = useRoute()
  const { navigateToSearch: navigateToSearchResults } = useNavigateToSearch('SearchResults')
  const { navigateToSearch: navigateToThematicSearch } = useNavigateToSearch('ThematicSearch')
  const currentView = route.name

  // Autocompletion inspired by https://github.com/algolia/doc-code-samples/tree/master/react-instantsearch-hooks-native/getting-started
  const { query: autocompleteQuery, refine: setAutocompleteQuery, clear } = useSearchBox(props)
  // An issue was opened to ask the integration of debounce directly in the lib : https://github.com/algolia/react-instantsearch/discussions/3555
  const debounceSetAutocompleteQuery = useRef(
    debounce(setAutocompleteQuery, SEARCH_DEBOUNCE_MS)
  ).current
  const { data: appEnableAutocomplete } = useAppEnableAutocomplete()
  const {
    inputProps: comboboxInputProps,
    onQueryChange,
    resetActiveOption,
  } = useSearchSuggestionsCombobox({
    suggestionsId,
    isOpen: isFocusOnSuggestions,
    isQueryEmpty: displayedQuery === '',
    onOpen: appEnableAutocomplete ? showSuggestions : undefined,
    onClose: onCloseSuggestions ?? hideSuggestions,
    onTabOut: onTabOutOfSuggestions,
  })

  const setQuery = useCallback(
    (value: string) => {
      setDisplayedQuery(value)
      if (appEnableAutocomplete) {
        debounceSetAutocompleteQuery(value)
        searchInHistory(value)
      }
    },
    [setDisplayedQuery, appEnableAutocomplete, debounceSetAutocompleteQuery, searchInHistory]
  )
  const onChangeText = useCallback(
    (value: string) => {
      setQuery(value)
      onQueryChange()
    },
    [setQuery, onQueryChange]
  )

  const pushWithSearch = useCallback(
    (
      partialSearchState: Partial<SearchState>,
      options: { reset?: boolean } = {},
      hasSearchedForBookKeyword?: boolean,
      hasSearchedForCinemaKeyword?: boolean
    ) => {
      const newSearchState = {
        ...searchState,
        ...(options.reset ? initialSearchState : {}),
        ...partialSearchState,
      }

      dispatch({
        type: 'SET_STATE',
        payload: newSearchState,
      })

      if (hasSearchedForBookKeyword || hasSearchedForCinemaKeyword) {
        return navigateToThematicSearch(newSearchState, defaultDisabilitiesProperties)
      }

      if (newSearchState.query !== '') {
        navigateToSearchResults(newSearchState, defaultDisabilitiesProperties)
      }
    },
    [dispatch, navigateToThematicSearch, navigateToSearchResults, searchState]
  )

  // Track when the InstantSearch query changes to synchronize it with
  // the React state.
  useEffect(
    function syncQueryWithAutocomplete() {
      // We bypass the state update if the input is focused to avoid concurrent
      // updates when typing.
      if (!inputRef.current?.isFocused() && autocompleteQuery !== displayedQuery) {
        setQuery(autocompleteQuery)
      }
    },
    // avoid conflicts when local query state is updating
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [autocompleteQuery]
  )

  useEffect(
    function syncQueryWithSearchState() {
      // If the user select a value in autocomplete list it must be display in search input
      if (searchState.query !== displayedQuery || searchState.query !== autocompleteQuery) {
        setQuery(searchState.query)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchState.query]
  )

  const resetQuery = useCallback(() => {
    inputRef.current?.focus()
    clear()
    setQuery('')
    searchInHistory('')
    if (appEnableAutocomplete) {
      showSuggestions()
    } else {
      hideSuggestions()
    }
    pushWithSearch({ query: '' })
  }, [
    clear,
    setQuery,
    searchInHistory,
    appEnableAutocomplete,
    showSuggestions,
    hideSuggestions,
    pushWithSearch,
  ])

  const hideSuggestionsAndFocusContent = useHideSuggestionsAndFocus(contentTargetId)
  const unfocus = useCallback(() => {
    Keyboard.dismiss()
    setQuery(searchState.query)
    hideSuggestionsAndFocusContent()
  }, [hideSuggestionsAndFocusContent, searchState.query, setQuery])

  const onSubmitQuery = useCallback(
    (event: NativeSyntheticEvent<TextInputSubmitEditingEventData>) => {
      const queryText = event.nativeEvent.text
      if (queryText.length > 150) {
        showErrorSnackBar('Ta recherche ne peut pas faire plus de 150 caractères.')
        return
      }
      if (queryText.length < 1 && Platform.OS !== 'android') return
      // When we hit enter from landing, keep a venue selected on this page but drop a
      // category previously applied by a category button (that navigation is a separate flow).
      addSearchHistory({ query: queryText })
      const searchId = uuidv4()

      let partialSearchState: Partial<SearchState> = {
        query: queryText,
        locationFilter: searchState.locationFilter,
        venue: searchState.venue,
        offerCategories: searchState.offerCategories,
        offerNativeCategories: searchState.offerNativeCategories,
        gtls: searchState.gtls,
        searchId,
        isAutocomplete: undefined,
        isFromHistory: undefined,
      }

      if (currentView === SearchView.Thematic || currentView === SearchView.Landing) {
        partialSearchState = {
          ...partialSearchState,
          offerCategories: offerCategories ?? [],
          offerNativeCategories: [],
          gtls: [],
        }
      }

      let hasSearchedForBookKeyword = false
      let hasSearchedForCinemaKeyword = false
      if (currentView === SearchView.Landing) {
        hasSearchedForBookKeyword = BOOK_KEYWORD_PATTERN.test(queryText.trim())
        hasSearchedForCinemaKeyword = CINEMA_KEYWORD_PATTERN.test(queryText.trim())

        if (hasSearchedForBookKeyword || hasSearchedForCinemaKeyword) {
          partialSearchState = {
            ...partialSearchState,
            query: queryText.trim(),
            offerCategories: hasSearchedForBookKeyword
              ? [SearchGroupNameEnumv2.LIVRES]
              : [SearchGroupNameEnumv2.CINEMA],
          }
        }

        if (
          CINEMA_KEYWORD_PATTERN.test(
            queryText
              .normalize('NFD')
              .replaceAll(/[\u0300-\u036f]/g, '')
              .trim()
          )
        ) {
          void analytics.logHasSearchedCinemaQuery()
        }
      }

      pushWithSearch(partialSearchState, {}, hasSearchedForBookKeyword, hasSearchedForCinemaKeyword)
      hideSuggestions()
    },
    [
      addSearchHistory,
      currentView,
      searchState.locationFilter,
      searchState.venue,
      searchState.offerCategories,
      searchState.offerNativeCategories,
      searchState.gtls,
      pushWithSearch,
      hideSuggestions,
      offerCategories,
    ]
  )

  useEffect(
    function cancelPendingAutocompleteQueryOnUnmount() {
      return () => debounceSetAutocompleteQuery.cancel()
    },
    [debounceSetAutocompleteQuery]
  )

  const onBlur = () => {
    suggestionsAccessibility.setInputFocused(false)
    resetActiveOption()
  }

  const onFocus = () => {
    suggestionsAccessibility.setInputFocused(true)
    if (isFocusOnSuggestions && appEnableAutocomplete) return
    // Avoid the redirection on suggestions view when user is on a results view
    // (not useful in this case because we don't have suggestions)
    // or suggestions view if it's the current view when feature flag deactivated
    if (isFocusOnSuggestions && !appEnableAutocomplete) return
    searchInHistory(searchState.query)
    showSuggestions()
  }

  const disableInputClearButton =
    (currentView === SearchView.Results || currentView === SearchView.Thematic) &&
    !isFocusOnSuggestions &&
    !isDesktopViewport

  return (
    <RowContainer
      nativeID={suggestionsId ? getSearchSuggestionsSearchBoxId(suggestionsId) : undefined}>
      {accessibleHiddenTitle ? (
        <HiddenAccessibleText {...setTextSemantic('h1')}>
          {accessibleHiddenTitle}
        </HiddenAccessibleText>
      ) : null}
      <SearchInputContainer {...props}>
        <SearchInputA11yContainer>
          {isFocusOnSuggestions ? (
            <StyledView
              nativeID={
                suggestionsId ? getSearchSuggestionsBackButtonId(suggestionsId) : undefined
              }>
              <Button
                iconButton
                variant="tertiary"
                color="neutral"
                icon={ArrowPrevious}
                onPress={onCloseSuggestions ?? unfocus}
                accessibilityLabel="Revenir en arrière"
              />
            </StyledView>
          ) : null}
          <FlexView layout={LinearTransition.duration(250)}>
            <InputContainer ref={inputContainerRef}>
              <SearchInput
                label="Rechercher dans le catalogue"
                ref={inputRef}
                value={displayedQuery}
                onChangeText={onChangeText}
                onSubmitEditing={onSubmitQuery}
                onClear={resetQuery}
                nativeAutoFocus={Platform.OS !== 'web'}
                onFocus={onFocus}
                onBlur={onBlur}
                focusable={isFocusOnSuggestions}
                testID="searchInput"
                disableClearButton={disableInputClearButton}
                aria-describedby={[accessibilityDescribedBy, suggestionsAccessibility.descriptionId]
                  .filter(Boolean)
                  .join(' ')}
                {...comboboxInputProps}
              />
            </InputContainer>
          </FlexView>
        </SearchInputA11yContainer>
      </SearchInputContainer>
      <HiddenAccessibleText nativeID={accessibilityDescribedBy}>
        {Platform.OS === 'web'
          ? `${SEARCH_INPUT_HINT}. ${SUGGESTIONS_KEYBOARD_HINT}`
          : SEARCH_INPUT_HINT}
      </HiddenAccessibleText>
    </RowContainer>
  )
}

const RowContainer = styled.View({
  flexDirection: 'row',
  width: '100%',
})

const SearchInputContainer = styled.View({
  flexDirection: 'row',
  flex: 1,
})

const SearchInputA11yContainer = styled.View({
  flex: 1,
  flexDirection: 'row',
  alignItems: 'flex-end',
})

const StyledView = styled.View(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  width: theme.designSystem.size.spacing['3xl'],
  height: theme.designSystem.size.spacing['3xl'],
}))

const FlexView = styled(Animated.View)({
  flex: 1,
  flexDirection: 'row',
})

const InputContainer = styled.View({
  flex: 1,
})
