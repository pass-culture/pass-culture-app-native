import { Linking } from 'react-native'

export const getInitialDeeplink = (): Promise<string | null> => Linking.getInitialURL()
