import { FlashListProps, ViewToken } from '@shopify/flash-list'
import { useCallback, useEffect, useEffectEvent, useRef } from 'react'

type GetViewToken<T> = () => Pick<ViewToken<T>, 'item' | 'key' | 'index'>

export type ObserveItem<T> = (element: Element, getViewToken: GetViewToken<T>) => () => void

type Params<T> = Pick<FlashListProps<T>, 'viewabilityConfig' | 'onViewableItemsChanged'>

const DEFAULT_MINIMUM_VIEW_TIME = 250

const byIndex = <T>(a: ViewToken<T>, b: ViewToken<T>) => (a.index ?? 0) - (b.index ?? 0)

export const useViewableItemsObserver = <T>({
  viewabilityConfig,
  onViewableItemsChanged,
}: Params<T>): ObserveItem<T> => {
  const itemVisiblePercentThreshold = viewabilityConfig?.itemVisiblePercentThreshold ?? 0
  const minimumViewTime = viewabilityConfig?.minimumViewTime ?? DEFAULT_MINIMUM_VIEW_TIME

  const notifyViewableItemsChanged = useEffectEvent(
    (info: { viewableItems: ViewToken<T>[]; changed: ViewToken<T>[] }) =>
      onViewableItemsChanged?.(info)
  )
  const observerRef = useRef<IntersectionObserver | null>(null)
  const observedItemsRef = useRef(new Map<Element, GetViewToken<T>>())
  const viewableItemsRef = useRef(new Map<Element, ViewToken<T>>())
  const pendingItemsRef = useRef(new Map<Element, ReturnType<typeof setTimeout>>())

  const cancelPending = useCallback((element: Element) => {
    clearTimeout(pendingItemsRef.current.get(element))
    pendingItemsRef.current.delete(element)
  }, [])

  useEffect(
    function observeItemsViewability() {
      const IntersectionObserverAPI = globalThis.IntersectionObserver
      if (typeof IntersectionObserverAPI !== 'function') return

      const observedItems = observedItemsRef.current
      const viewableItems = viewableItemsRef.current
      const pendingItems = pendingItemsRef.current
      const threshold = itemVisiblePercentThreshold / 100

      const setViewability = (element: Element, isViewable: boolean) => {
        const getViewToken = observedItems.get(element)
        if (!getViewToken) return

        const token = { ...getViewToken(), isViewable, timestamp: Date.now() }
        if (isViewable) viewableItems.set(element, token)
        else viewableItems.delete(element)

        notifyViewableItemsChanged({
          viewableItems: [...viewableItems.values()].sort(byIndex),
          changed: [token],
        })
      }

      const observer = new IntersectionObserverAPI(
        (entries) => {
          entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
            if (isIntersecting && intersectionRatio >= threshold) {
              if (viewableItems.has(target) || pendingItems.has(target)) return
              const timeout = setTimeout(() => {
                pendingItems.delete(target)
                setViewability(target, true)
              }, minimumViewTime)
              pendingItems.set(target, timeout)
              return
            }

            cancelPending(target)
            if (viewableItems.has(target)) setViewability(target, false)
          })
        },
        { threshold }
      )
      observerRef.current = observer
      observedItems.forEach((_, element) => observer.observe(element))

      return () => {
        observer.disconnect()
        observerRef.current = null
        pendingItems.forEach((timeout) => clearTimeout(timeout))
        pendingItems.clear()
        viewableItems.clear()
      }
    },
    [cancelPending, itemVisiblePercentThreshold, minimumViewTime]
  )

  return useCallback(
    (element, getViewToken) => {
      observedItemsRef.current.set(element, getViewToken)
      observerRef.current?.observe(element)

      return () => {
        observerRef.current?.unobserve(element)
        cancelPending(element)
        viewableItemsRef.current.delete(element)
        observedItemsRef.current.delete(element)
      }
    },
    [cancelPending]
  )
}
