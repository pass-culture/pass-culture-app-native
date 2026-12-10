import { Platform } from 'react-native'

type HoverStyleOptions = {
  isHover?: boolean
  textColor?: string
  underlineColor?: string
  borderColor?: string
  backgroundColor?: string
}

type HoverCSSProperties = {
  color?: string
  textDecoration?: 'underline' | 'none'
  textDecorationColor?: string
  borderColor?: string
  backgroundColor?: string
}

export const getHoverStyle = (options: HoverStyleOptions) => {
  const { isHover, textColor, underlineColor, borderColor, backgroundColor } = options
  if (Platform.OS !== 'web') return {}

  const hasAtLeastOne = textColor || underlineColor || borderColor || backgroundColor

  if (!hasAtLeastOne) return {}

  const hoverStyle: HoverCSSProperties = {}

  if (textColor) {
    hoverStyle.color = textColor
  }

  if (underlineColor) {
    hoverStyle.textDecoration = 'underline'
    hoverStyle.textDecorationColor = underlineColor
  }

  if (borderColor) {
    hoverStyle.borderColor = borderColor
  }

  if (backgroundColor) {
    hoverStyle.backgroundColor = backgroundColor
  }

  // Components passing `isHover` track hover in JS and are styled with styled-components/native,
  // which applies nested selectors (`&:hover`) unconditionally since v6.4
  if (!('isHover' in options)) {
    return {
      ['&:hover']: {
        ...hoverStyle,
        ['&:disabled']: {
          textDecoration: 'none',
          color: undefined,
          borderColor: undefined,
          backgroundColor: undefined,
        },
      },
    }
  }

  return isHover ? hoverStyle : {}
}
