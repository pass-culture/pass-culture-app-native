import { createStore } from 'libs/store/createStore'

// Whether the Adjust SDK can receive an event now: it drops the events received before initSdk or while disabled.
// Written only by libs/adjust, next to the calls that make the SDK usable or not.
type AdjustState = {
  isReady: boolean
}

const defaultState: AdjustState = {
  isReady: false,
}

const adjustStore = createStore({
  name: 'adjust',
  defaultState,
  actions: (set) => ({
    setIsReady: (isReady: boolean) => set({ isReady }),
  }),
  selectors: {
    selectIsReady: () => (state) => state.isReady,
  },
})

export const adjustActions = adjustStore.actions
export const adjustSelectors = adjustStore.selectors
export const { useIsReady: useIsAdjustReady } = adjustStore.hooks

const readyWaiters = new Set<() => void>()

// Calls back once, the next time the SDK can receive events. Kept in memory only: lost if the app is closed before.
export const onceAdjustReady = (callback: () => void) => {
  const unsubscribe = adjustStore.store.subscribe(
    (state) => state.isReady,
    (isReady) => {
      if (!isReady) return
      unsubscribe()
      readyWaiters.delete(unsubscribe)
      callback()
    }
  )
  readyWaiters.add(unsubscribe)
}

// These methods are only for tests: count and drop the callbacks still waiting for Adjust
export const countAdjustReadyWaitersForTests = () => readyWaiters.size
export const resetAdjustReadyWaitersForTests = () => {
  readyWaiters.forEach((unsubscribe) => unsubscribe())
  readyWaiters.clear()
}
