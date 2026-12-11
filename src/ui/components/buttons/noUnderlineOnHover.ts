import { Platform } from 'react-native'

// Nested selectors only exist on web: on native, styled-components turns them into an invalid style key
export const noUnderlineOnHover =
  Platform.OS === 'web' ? { '&:hover': { textDecorationLine: 'none' } } : {}
