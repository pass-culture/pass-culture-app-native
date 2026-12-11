// eslint-disable-next-line no-restricted-imports
import { isSafari, browserVersion } from 'react-device-detect'

import { CustomFocusOutlineProps } from 'ui/theme/customFocusOutline/type'

/*
 * The ':focus-visible' pseudo-class support starting with Safari 15.4 (https://caniuse.com/css-focus-visible)
 * The WICG ':focus-visible' polyfill (https://github.com/WICG/focus-visible) doesn't work.
 * If we add ':focus-visible', versions of Safari < 15.4 will not have button focus.
 */
const focus = isSafari && Number(browserVersion) < 15.4 ? '&:focus' : '&:focus-visible'

export function customFocusOutline(props: CustomFocusOutlineProps) {
  const { color, width, isFocus, noOffset = false, theme } = props
  const outlineRules = {
    outlineColor: color ?? theme.designSystem.color.outline.default,
    outlineWidth: width ?? theme.outline.width,
    outlineStyle: theme.outline.style,
    outlineOffset: noOffset ? 0 : theme.outline.offSet,
  }

  // Components passing `isFocus` track focus in JS and are styled with styled-components/native,
  // which applies nested selectors (`&:focus-visible`, `&:active`) unconditionally since v6.4
  if ('isFocus' in props) return isFocus ? outlineRules : {}

  return {
    [focus]: outlineRules,
    ['&:active']: { outline: 'none', opacity: theme.activeOpacity },
  }
}
