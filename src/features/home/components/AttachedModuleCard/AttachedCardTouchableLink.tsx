import styled from 'styled-components/native'

import { InternalTouchableLink } from 'ui/components/touchableLink/InternalTouchableLink'

// The attached card fills the link and would cover its inset focus outline: the outline is drawn outside
export const AttachedCardTouchableLink = styled(InternalTouchableLink)(({ theme }) => ({
  outlineOffset: theme.outline.offSet,
  outlineColor: '-webkit-focus-ring-color',
}))
