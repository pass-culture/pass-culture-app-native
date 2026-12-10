import { DefaultTheme } from 'styled-components/native'

import { theme } from 'theme'
import { customFocusOutline } from 'ui/theme/customFocusOutline/customFocusOutline'

const currentTheme = theme as DefaultTheme
const color = currentTheme.designSystem.color.outline.inverted

describe('customWebFocusOutline', () => {
  it('should display the custom outline if isFocus = true', () => {
    const result = customFocusOutline({ theme: currentTheme, isFocus: true })

    expect(result).toEqual({
      outlineColor: theme.designSystem.color.outline.default,
      outlineStyle: theme.outline.style,
      outlineWidth: theme.outline.width,
      outlineOffset: theme.outline.offSet,
    })
  })

  it('should change the custom outline color if useFocus = true and uses custom color', () => {
    const result = customFocusOutline({ theme: currentTheme, color, isFocus: true })

    expect(result).toEqual({
      outlineColor: theme.designSystem.color.outline.inverted,
      outlineStyle: theme.outline.style,
      outlineWidth: theme.outline.width,
      outlineOffset: theme.outline.offSet,
    })
  })

  it('should change the custom outline width if useFocus = true and uses custom width', () => {
    const result = customFocusOutline({ theme: currentTheme, width: 1, isFocus: true })

    expect(result).toEqual({
      outlineColor: theme.designSystem.color.outline.default,
      outlineStyle: theme.outline.style,
      outlineWidth: 1,
      outlineOffset: theme.outline.offSet,
    })
  })

  it('should not display the outline when isFocus = false', () => {
    const result = customFocusOutline({ theme: currentTheme, isFocus: false })

    expect(result).toEqual({})
  })

  it('should not display the outline when isFocus is passed as undefined', () => {
    const result = customFocusOutline({ theme: currentTheme, isFocus: undefined })

    expect(result).toEqual({})
  })

  it('should display the custom outline on focus-visible when isFocus is not passed', () => {
    const result = customFocusOutline({ theme: currentTheme })

    expect(result).toEqual({
      '&:active': { outline: 'none', opacity: theme.activeOpacity },
      '&:focus-visible': {
        outlineColor: theme.designSystem.color.outline.default,
        outlineStyle: theme.outline.style,
        outlineWidth: theme.outline.width,
        outlineOffset: theme.outline.offSet,
      },
    })
  })

  it('should change the custom outline color when isFocus is not passed and uses custom color', () => {
    const result = customFocusOutline({ theme: currentTheme, color })

    expect(result).toEqual({
      '&:active': { outline: 'none', opacity: theme.activeOpacity },
      '&:focus-visible': {
        outlineColor: theme.designSystem.color.outline.inverted,
        outlineStyle: theme.outline.style,
        outlineWidth: theme.outline.width,
        outlineOffset: theme.outline.offSet,
      },
    })
  })

  it('should change the custom outline width when isFocus is not passed and uses custom width', () => {
    const result = customFocusOutline({ theme: currentTheme, width: 1 })

    expect(result).toEqual({
      '&:active': { outline: 'none', opacity: theme.activeOpacity },
      '&:focus-visible': {
        outlineColor: theme.designSystem.color.outline.default,
        outlineStyle: theme.outline.style,
        outlineWidth: 1,
        outlineOffset: theme.outline.offSet,
      },
    })
  })
})
