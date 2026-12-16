import { FlashListProps } from '@shopify/flash-list'
import React from 'react'

import { act, fireEvent, render, screen, within } from 'tests/utils/web'
import { AccessibleFlashList } from 'ui/components/AccessibleFlashList/AccessibleFlashList'
import { Typo } from 'ui/theme'

type Item = { id: string; title: string }

const items: Item[] = [
  { id: '1', title: 'Première offre' },
  { id: '2', title: 'Deuxième offre' },
  { id: '3', title: 'Troisième offre' },
]

const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 100, minimumViewTime: 300 }

let observerCallback: IntersectionObserverCallback | undefined
const observedElements: Element[] = []

const installIntersectionObserver = () => {
  globalThis.IntersectionObserver = jest.fn((callback: IntersectionObserverCallback) => {
    observerCallback = callback
    return {
      observe: (element: Element) => observedElements.push(element),
      unobserve: jest.fn(),
      disconnect: jest.fn(),
      takeRecords: () => [],
    }
  }) as unknown as typeof globalThis.IntersectionObserver
}

const renderAccessibleFlashList = (props: Partial<FlashListProps<Item>> = {}) =>
  render(
    <AccessibleFlashList
      testID="accessibleFlashList"
      accessibilityRole="list"
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <Typo.Body>{item.title}</Typo.Body>}
      ListHeaderComponent={<Typo.Title3>Les offres</Typo.Title3>}
      {...props}
    />
  )

const scrollListTo = (scrollTop: number) => {
  const scrollView = screen.getByTestId('accessibleFlashList')
  Object.defineProperties(scrollView, {
    scrollTop: { value: scrollTop, configurable: true },
    scrollHeight: { value: 3000, configurable: true },
    offsetHeight: { value: 500, configurable: true },
  })
  fireEvent.scroll(scrollView)
  act(() => {
    jest.advanceTimersByTime(200)
  })
}

describe('<AccessibleFlashList />', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    observerCallback = undefined
    observedElements.length = 0
    installIntersectionObserver()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should render each item as an item of a single list', () => {
    renderAccessibleFlashList()

    const list = screen.getByRole('list')

    expect(within(list).getAllByRole('listitem')).toHaveLength(items.length)
  })

  it('should render the header outside of the list', () => {
    renderAccessibleFlashList()

    expect(screen.getByText('Les offres')).toBeInTheDocument()
    expect(within(screen.getByRole('list')).queryByText('Les offres')).not.toBeInTheDocument()
  })

  it('should render a separator between items only', () => {
    renderAccessibleFlashList({ ItemSeparatorComponent: () => <Typo.Body>séparateur</Typo.Body> })

    expect(screen.getAllByText('séparateur')).toHaveLength(items.length - 1)
  })

  it('should render the empty component instead of the list when there is no item', () => {
    renderAccessibleFlashList({ data: [], ListEmptyComponent: <Typo.Body>Aucune offre</Typo.Body> })

    expect(screen.getByText('Aucune offre')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  describe('onEndReached', () => {
    it('should be called when scrolling close to the end of the list', () => {
      const onEndReached = jest.fn()
      renderAccessibleFlashList({ onEndReached })

      scrollListTo(2300)

      expect(onEndReached).toHaveBeenCalledTimes(1)
    })

    it('should not be called when scrolling far from the end of the list', () => {
      const onEndReached = jest.fn()
      renderAccessibleFlashList({ onEndReached })

      scrollListTo(1000)

      expect(onEndReached).not.toHaveBeenCalled()
    })

    it('should be called only once while staying close to the end of the list', () => {
      const onEndReached = jest.fn()
      renderAccessibleFlashList({ onEndReached })

      scrollListTo(2300)
      scrollListTo(2400)

      expect(onEndReached).toHaveBeenCalledTimes(1)
    })

    it('should be called again when coming back close to the end of the list', () => {
      const onEndReached = jest.fn()
      renderAccessibleFlashList({ onEndReached })

      scrollListTo(2300)
      scrollListTo(1000)
      scrollListTo(2300)

      expect(onEndReached).toHaveBeenCalledTimes(2)
    })
  })

  it('should forward scroll events', () => {
    const onScroll = jest.fn()
    renderAccessibleFlashList({ onScroll })

    scrollListTo(1000)

    expect(onScroll).toHaveBeenCalledWith(
      expect.objectContaining({
        nativeEvent: expect.objectContaining({ contentOffset: { x: 0, y: 1000 } }),
      })
    )
  })

  it('should notify an item as viewable once it stayed fully visible for the minimum view time', () => {
    const onViewableItemsChanged = jest.fn()
    renderAccessibleFlashList({
      onViewableItemsChanged,
      viewabilityConfig: VIEWABILITY_CONFIG,
    })

    act(() => {
      observerCallback?.(
        [
          {
            target: observedElements[1],
            isIntersecting: true,
            intersectionRatio: 1,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      )
    })
    act(() => {
      jest.advanceTimersByTime(VIEWABILITY_CONFIG.minimumViewTime)
    })

    const viewToken = {
      key: '2',
      index: 1,
      item: items[1],
      isViewable: true,
      timestamp: expect.any(Number),
    }

    expect(onViewableItemsChanged).toHaveBeenCalledWith({
      viewableItems: [viewToken],
      changed: [viewToken],
    })
  })
})
