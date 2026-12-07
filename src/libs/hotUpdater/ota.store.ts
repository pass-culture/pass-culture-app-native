import { Platform } from 'react-native'

import { env } from 'libs/environment/env'
import { prepareHotUpdaterBundle } from 'libs/hotUpdater/prepareHotUpdaterBundle'
import { createStore } from 'libs/store/createStore'

type OtaStoreState = {
  isReady: boolean
}

export const shouldWaitForOtaBundle = (isDev: boolean, envName: string, os: Platform['OS']) =>
  !isDev && envName === 'testing' && os !== 'web'

const waitForOtaBundle = shouldWaitForOtaBundle(__DEV__, env.ENV, Platform.OS)

const defaultState: OtaStoreState = {
  isReady: !waitForOtaBundle,
}

export const otaStore = createStore({
  name: 'ota-store',
  defaultState,
  actions: (set) => ({
    setIsReady: (isReady: boolean) => {
      set({ isReady })
    },
  }),
  selectors: {
    selectIsReady: () => (state: OtaStoreState) => state.isReady,
  },
})

export const loadOtaBundle = async () => {
  await prepareHotUpdaterBundle()
  otaStore.actions.setIsReady(true)
}

if (waitForOtaBundle) void loadOtaBundle()
