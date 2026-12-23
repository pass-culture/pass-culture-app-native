import { act, renderHook } from 'tests/utils/web'
import { useViewableItemsObserver } from 'ui/components/AccessibleFlashList/useViewableItemsObserver'

const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 100, minimumViewTime: 300 }

const observeMock = jest.fn()
const unobserveMock = jest.fn()
const disconnectMock = jest.fn()
let observerCallback: IntersectionObserverCallback | undefined
let observerOptions: IntersectionObserverInit | undefined

const installIntersectionObserver = () => {
  globalThis.IntersectionObserver = jest.fn(
    (callback: IntersectionObserverCallback, options?: IntersectionObserverInit) => {
      observerCallback = callback
      observerOptions = options
      return {
        observe: observeMock,
        unobserve: unobserveMock,
        disconnect: disconnectMock,
        takeRecords: () => [],
      }
    }
  ) as unknown as typeof globalThis.IntersectionObserver
}

const emitIntersection = (target: Element, intersectionRatio: number) =>
  act(() => {
    observerCallback?.(
      [
        {
          target,
          isIntersecting: intersectionRatio > 0,
          intersectionRatio,
        } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver
    )
  })

const waitMinimumViewTime = () =>
  act(() => {
    jest.advanceTimersByTime(VIEWABILITY_CONFIG.minimumViewTime)
  })

const renderViewableItemsObserver = () => {
  const onViewableItemsChanged = jest.fn()
  const { result, unmount } = renderHook(() =>
    useViewableItemsObserver({ viewabilityConfig: VIEWABILITY_CONFIG, onViewableItemsChanged })
  )
  const observeItem = (index: number) => {
    const element = document.createElement('div')
    const unobserve = result.current(element, () => ({
      key: `offer-${index}`,
      index,
      item: { objectID: `offer-${index}` },
    }))
    return { element, unobserve }
  }
  return { observeItem, onViewableItemsChanged, unmount }
}

describe('useViewableItemsObserver', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    observerCallback = undefined
    observerOptions = undefined
    installIntersectionObserver()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should observe items with the visible percent threshold', () => {
    const { observeItem } = renderViewableItemsObserver()

    const { element } = observeItem(0)

    expect(observerOptions).toEqual({ threshold: 1 })
    expect(observeMock).toHaveBeenCalledWith(element)
  })

  it('should notify an item as viewable once it stayed fully visible for the minimum view time', () => {
    const { observeItem, onViewableItemsChanged } = renderViewableItemsObserver()
    const { element } = observeItem(3)

    emitIntersection(element, 1)

    expect(onViewableItemsChanged).not.toHaveBeenCalled()

    waitMinimumViewTime()

    const viewToken = {
      key: 'offer-3',
      index: 3,
      item: { objectID: 'offer-3' },
      isViewable: true,
      timestamp: expect.any(Number),
    }

    expect(onViewableItemsChanged).toHaveBeenCalledTimes(1)
    expect(onViewableItemsChanged).toHaveBeenCalledWith({
      viewableItems: [viewToken],
      changed: [viewToken],
    })
  })

  it('should not notify an item that left the viewport before the minimum view time', () => {
    const { observeItem, onViewableItemsChanged } = renderViewableItemsObserver()
    const { element } = observeItem(0)

    emitIntersection(element, 1)
    emitIntersection(element, 0)
    waitMinimumViewTime()

    expect(onViewableItemsChanged).not.toHaveBeenCalled()
  })

  it('should not notify an item that is only partially visible', () => {
    const { observeItem, onViewableItemsChanged } = renderViewableItemsObserver()
    const { element } = observeItem(0)

    emitIntersection(element, 0.9)
    waitMinimumViewTime()

    expect(onViewableItemsChanged).not.toHaveBeenCalled()
  })

  it('should notify a viewable item as not viewable anymore when it leaves the viewport', () => {
    const { observeItem, onViewableItemsChanged } = renderViewableItemsObserver()
    const { element } = observeItem(0)
    emitIntersection(element, 1)
    waitMinimumViewTime()

    emitIntersection(element, 0.5)

    expect(onViewableItemsChanged).toHaveBeenLastCalledWith({
      viewableItems: [],
      changed: [
        {
          key: 'offer-0',
          index: 0,
          item: { objectID: 'offer-0' },
          isViewable: false,
          timestamp: expect.any(Number),
        },
      ],
    })
  })

  it('should list the viewable items sorted by index', () => {
    const { observeItem, onViewableItemsChanged } = renderViewableItemsObserver()
    const { element: secondElement } = observeItem(2)
    const { element: firstElement } = observeItem(1)

    emitIntersection(secondElement, 1)
    waitMinimumViewTime()
    emitIntersection(firstElement, 1)
    waitMinimumViewTime()

    expect(onViewableItemsChanged).toHaveBeenLastCalledWith(
      expect.objectContaining({
        viewableItems: [
          expect.objectContaining({ index: 1 }),
          expect.objectContaining({ index: 2 }),
        ],
      })
    )
  })

  it('should stop observing an item when it is unobserved', () => {
    const { observeItem, onViewableItemsChanged } = renderViewableItemsObserver()
    const { element, unobserve } = observeItem(0)
    emitIntersection(element, 1)

    unobserve()
    waitMinimumViewTime()

    expect(unobserveMock).toHaveBeenCalledWith(element)
    expect(onViewableItemsChanged).not.toHaveBeenCalled()
  })

  it('should disconnect the observer on unmount', () => {
    const { unmount } = renderViewableItemsObserver()

    unmount()

    expect(disconnectMock).toHaveBeenCalledTimes(1)
  })
})
