import { DefaultTheme } from 'styled-components/native'

// The thumbnail fills the button and the global reset removes the button outline (index.html):
// the native focus ring color is drawn outside the thumbnail, or inside it when the button is
// full width and its sides would be clipped (the thumbnail must then be placed below the outline)
export const videoThumbnailFocusOutline = (
  theme: DefaultTheme,
  isFocus: boolean,
  { inset = false }: { inset?: boolean } = {}
) =>
  isFocus
    ? {
        outlineColor: '-webkit-focus-ring-color',
        outlineStyle: theme.outline.style,
        outlineWidth: theme.outline.width,
        outlineOffset: inset ? -theme.outline.width : theme.outline.offSet,
      }
    : {}
