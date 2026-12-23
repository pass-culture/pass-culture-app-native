import React, { RefObject, useCallback, useEffect, useId, useRef, useState } from 'react'
import { Keyboard, Platform, Pressable, TextInput as RNTextInput, View } from 'react-native'
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import styled, { useTheme } from 'styled-components/native'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { SearchBox } from 'features/search/components/SearchBox/SearchBox'
import { SearchSuggestions } from 'features/search/components/SearchSuggestions/SearchSuggestions'
import { SearchSuggestionsAnnouncer } from 'features/search/components/SearchSuggestionsStatus/SearchSuggestionsAnnouncer'
import { useSearchHistory } from 'features/search/helpers/useSearchHistory/useSearchHistory'
import { ThematicSuggestionsInstantSearch } from 'features/search/pages/ThematicSearch/ThematicSearchBar'
import { useEscapeKeyAction } from 'ui/hooks/useEscapeKeyAction'
import { Search } from 'ui/svg/icons/Search'

type Rect = { x: number; y: number; width: number; height: number }

// Symmetric easing: the closing plays the opening backwards, at the same speed
const ANIMATION_DURATION = 200
const ANIMATION_EASING = Easing.inOut(Easing.cubic)

// Progress ranges: the search button grows into the field, then the search box and its
// suggestions appear
const BACKGROUND_RANGE = [0, 0.3]
const FIELD_GROWTH_RANGE = [0, 0.55]
const SEARCH_BOX_RANGE = [0.45, 0.7]
const SUGGESTIONS_RANGE = [0.55, 0.85]
const SUGGESTIONS_TRANSLATE_Y = 8

const FRAME_BORDER_WIDTH = 1

const EMPTY_RECT: Rect = { x: 0, y: 0, width: 0, height: 0 }

const measureInWindow = (view: View | null) =>
  new Promise<Rect | null>((resolve) => {
    if (!view) {
      resolve(null)
      return
    }
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }))
  })

type Props = {
  isOpen: boolean
  searchButtonRef: RefObject<View | null>
  offerCategories: SearchGroupNameEnumv2[]
  onOpen: VoidFunction
  onClose: VoidFunction
  onClosed: VoidFunction
}

export const ThematicSearchOverlay = ({
  isOpen,
  searchButtonRef,
  offerCategories,
  onOpen,
  onClose,
  onClosed,
}: Props) => {
  const theme = useTheme()
  const { top } = useSafeAreaInsets()
  const suggestionsId = useId()
  const { setQueryHistory, queryHistory, addToHistory, removeFromHistory, filteredHistory } =
    useSearchHistory()
  const searchInHistory = useCallback((query: string) => setQueryHistory(query), [setQueryHistory])

  const rootRef = useRef<View>(null)
  const inputContainerRef = useRef<View>(null)
  const inputRef = useRef<RNTextInput | null>(null)
  const isOpenRef = useRef(isOpen)
  const isMeasuredRef = useRef(false)
  // The search box is mounted after the overlay: its field can only be measured once laid out
  const [isSearchBoxLaidOut, setIsSearchBoxLaidOut] = useState(false)
  const onSearchBoxLayout = useCallback(() => {
    if (inputContainerRef.current) setIsSearchBoxLaidOut(true)
  }, [])

  // Linear time of the animation, eased into the progress: an interrupted animation goes back
  // from where it is, in the time already spent
  const time = useSharedValue(0)
  const progress = useDerivedValue(() => ANIMATION_EASING(time.value), [time])
  const origin = useSharedValue(EMPTY_RECT)
  const target = useSharedValue(EMPTY_RECT)
  const iconTargetOffset = useSharedValue(0)

  const inputHeight = theme.inputs.height.small
  const iconSize = theme.designSystem.size.icon.m
  const searchButtonIconSize = theme.designSystem.size.icon.button
  // Gap between the icon of the field and its text input (IconContainer of the design system
  // TextInput, whose icon cannot be measured)
  const fieldIconGap = theme.designSystem.size.spacing.s

  const focusInput = useCallback(() => {
    if (isOpenRef.current) inputRef.current?.focus()
  }, [])

  useEffect(
    function animateOpeningOrClosing() {
      isOpenRef.current = isOpen

      const animateTo = (value: number, onFinished: VoidFunction) =>
        time.set(
          withTiming(
            value,
            {
              duration: ANIMATION_DURATION * Math.abs(value - time.get()),
              easing: Easing.linear,
            },
            (finished) => {
              'worklet'
              if (finished) scheduleOnRN(onFinished)
            }
          )
        )

      if (!isOpen) {
        Keyboard.dismiss()
        inputRef.current?.blur()
        animateTo(0, onClosed)
        return
      }

      // The keyboard opens with the focus, once the field is in place
      const animateOpening = () => animateTo(1, focusInput)

      if (isMeasuredRef.current) {
        animateOpening()
        return
      }
      if (!isSearchBoxLaidOut) return

      let isCancelled = false
      void Promise.all([
        measureInWindow(rootRef.current),
        measureInWindow(searchButtonRef.current),
        measureInWindow(inputContainerRef.current),
        measureInWindow(inputRef.current),
      ]).then(([root, searchButton, inputContainer, input]) => {
        if (isCancelled || !root) return
        // The input is at the bottom of its container, under its label
        const field = inputContainer
          ? {
              x: inputContainer.x - root.x,
              y: inputContainer.y - root.y + inputContainer.height - inputHeight,
              width: inputContainer.width,
              height: inputHeight,
            }
          : EMPTY_RECT
        target.set(field)
        // The icon of the field is right before its text input
        if (input)
          iconTargetOffset.set(
            input.x - root.x - fieldIconGap - iconSize - field.x - FRAME_BORDER_WIDTH
          )
        origin.set(
          searchButton
            ? { ...searchButton, x: searchButton.x - root.x, y: searchButton.y - root.y }
            : field
        )
        isMeasuredRef.current = true
        animateOpening()
      })

      return () => {
        isCancelled = true
      }
    },
    [
      isOpen,
      isSearchBoxLaidOut,
      time,
      origin,
      target,
      searchButtonRef,
      inputHeight,
      iconTargetOffset,
      iconSize,
      fieldIconGap,
      onClosed,
      focusInput,
    ]
  )

  useEscapeKeyAction(onClose)

  const backgroundStyle = useAnimatedStyle(
    () => ({
      opacity: interpolate(progress.value, BACKGROUND_RANGE, [0, 1], Extrapolation.CLAMP),
    }),
    [progress]
  )

  const frameStyle = useAnimatedStyle(() => {
    const growth = interpolate(progress.value, FIELD_GROWTH_RANGE, [0, 1], Extrapolation.CLAMP)
    const from = origin.value
    const to = target.value
    return {
      // Hidden until measured
      opacity: to.width > 0 ? 1 : 0,
      width: from.width + (to.width - from.width) * growth,
      height: from.height + (to.height - from.height) * growth,
      transform: [
        { translateX: from.x + (to.x - from.x) * growth },
        { translateY: from.y + (to.y - from.y) * growth },
      ],
    }
  }, [progress, origin, target])

  // The icon goes from the center of the search button to the left of the field
  const frameIconStyle = useAnimatedStyle(() => {
    const growth = interpolate(progress.value, FIELD_GROWTH_RANGE, [0, 1], Extrapolation.CLAMP)
    const fromOffset = (origin.value.width - 2 * FRAME_BORDER_WIDTH - iconSize) / 2
    const fromScale = searchButtonIconSize / iconSize
    return {
      transform: [
        { translateX: fromOffset + (iconTargetOffset.value - fromOffset) * growth },
        { scale: fromScale + (1 - fromScale) * growth },
      ],
    }
  }, [progress, origin, iconSize, searchButtonIconSize, iconTargetOffset])

  const searchBoxStyle = useAnimatedStyle(
    () => ({
      opacity: interpolate(progress.value, SEARCH_BOX_RANGE, [0, 1], Extrapolation.CLAMP),
    }),
    [progress]
  )

  const suggestionsStyle = useAnimatedStyle(() => {
    const value = interpolate(progress.value, SUGGESTIONS_RANGE, [0, 1], Extrapolation.CLAMP)
    return {
      opacity: value,
      transform: [{ translateY: (1 - value) * SUGGESTIONS_TRANSLATE_Y }],
    }
  }, [progress])

  return (
    // While closing, the page is readable again instead of the search
    <Root ref={rootRef} pointerEvents={isOpen ? 'auto' : 'box-none'} aria-hidden={!isOpen}>
      <Background style={backgroundStyle} pointerEvents={isOpen ? 'auto' : 'none'} />
      {/* While closing, the frame stays pressable to reopen the search from where it is */}
      <Frame style={frameStyle} aria-hidden>
        <FramePressable onPress={onOpen} disabled={isOpen} accessible={false} focusable={false}>
          <FrameIcon style={frameIconStyle}>
            <Search size={iconSize} color={theme.designSystem.color.icon.default} />
          </FrameIcon>
        </FramePressable>
      </Frame>
      <Content
        paddingTop={Platform.OS === 'ios' ? top : top + theme.designSystem.size.spacing.s}
        pointerEvents={isOpen ? 'auto' : 'none'}>
        <ThematicSuggestionsInstantSearch offerCategories={offerCategories}>
          <SearchBoxContainer style={searchBoxStyle} onLayout={onSearchBoxLayout}>
            <SearchBox
              suggestionsId={suggestionsId}
              addSearchHistory={addToHistory}
              searchInHistory={searchInHistory}
              offerCategories={offerCategories}
              inputRef={inputRef}
              inputContainerRef={inputContainerRef}
              onCloseSuggestions={onClose}
              onTabOutOfSuggestions={onClose}
            />
          </SearchBoxContainer>
          <SuggestionsContainer style={suggestionsStyle}>
            <SearchSuggestions
              suggestionsId={suggestionsId}
              queryHistory={queryHistory}
              addToHistory={addToHistory}
              removeFromHistory={removeFromHistory}
              filteredHistory={filteredHistory}
              shouldNavigateToSearchResults
              offerCategories={offerCategories}
            />
          </SuggestionsContainer>
          <SearchSuggestionsAnnouncer id={suggestionsId} query={queryHistory} visible={isOpen} />
        </ThematicSuggestionsInstantSearch>
      </Content>
    </Root>
  )
}

// While closing, the search lets the page underneath receive the touches
const Root = styled.View(({ theme }) => ({
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  zIndex: theme.zIndex.headerNav,
}))

const Background = styled(Animated.View)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  backgroundColor: theme.designSystem.color.background.default,
}))

const Frame = styled(Animated.View)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  borderWidth: FRAME_BORDER_WIDTH,
  // Same border as the search button and the field: the frame replaces them seamlessly
  borderColor: theme.designSystem.color.border.default,
  borderRadius: theme.designSystem.size.borderRadius.m,
  backgroundColor: theme.designSystem.color.background.default,
  overflow: 'hidden',
}))

const FramePressable = styled(Pressable)({
  flex: 1,
  justifyContent: 'center',
})

// Sized to the icon, so that it is scaled around its own center
const FrameIcon = styled(Animated.View)({
  alignSelf: 'flex-start',
})

const Content = styled.View<{ paddingTop: number }>(({ paddingTop }) => ({
  flex: 1,
  paddingTop,
}))

const SearchBoxContainer = styled(Animated.View)(({ theme }) => ({
  paddingHorizontal: theme.designSystem.size.spacing.l,
}))

const SuggestionsContainer = styled(Animated.View)({
  flex: 1,
})
