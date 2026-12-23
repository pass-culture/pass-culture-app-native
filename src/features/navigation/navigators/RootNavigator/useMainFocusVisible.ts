import { ViewProps } from 'react-native'

export const useMainFocusVisible = (): {
  isMainFocusVisible: boolean
  mainFocusProps: Pick<ViewProps, 'onFocus' | 'onBlur'>
} => ({ isMainFocusVisible: false, mainFocusProps: {} })
