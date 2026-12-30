import { PixelRatio, Platform } from 'react-native'

import { getLineHeightPx } from 'libs/parsers/getLineHeightPx'

// Height in px of one line of text, including the user's font scale
export function getScaledLineHeightPx(lineHeight: string | number): number {
  return getLineHeightPx(lineHeight, Platform.OS === 'web') * PixelRatio.getFontScale()
}
