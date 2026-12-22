import { createStore } from 'libs/store/createStore'

type State = { footerId: string | null }

const defaultState: State = { footerId: null }

const accessibilityFooterStore = createStore({
  name: 'accessibility-footer',
  defaultState,
  actions: (set, get) => ({
    registerFooter: (footerId: string) => set({ footerId }),
    unregisterFooter: (footerId: string) => {
      if (get().footerId === footerId) set({ footerId: null })
    },
  }),
  selectors: {
    selectFooterId: () => (state) => state.footerId,
  },
})

export const accessibilityFooterActions = accessibilityFooterStore.actions
export const { useFooterId } = accessibilityFooterStore.hooks
