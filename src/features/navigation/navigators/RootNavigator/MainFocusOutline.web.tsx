import styled from 'styled-components'

// Main's own outline would be covered by its content, so it is drawn on an overlay above it,
// with the native focus ring used by the other skip link targets (navigation, footer)
export const MainFocusOutline = styled.div(({ theme }) => ({
  position: 'absolute',
  inset: 0,
  outlineStyle: 'auto',
  outlineColor: '-webkit-focus-ring-color',
  outlineOffset: -theme.outline.width,
  pointerEvents: 'none',
  zIndex: theme.zIndex.floatingButton,
}))
