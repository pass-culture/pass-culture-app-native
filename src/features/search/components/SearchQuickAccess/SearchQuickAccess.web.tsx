import React, { MouseEvent } from 'react'

import { useHideSuggestionsAndFocus } from 'features/search/helpers/useHideSuggestionsAndFocus'
import { QuickAccess } from 'ui/web/link/QuickAccess'

type SearchQuickAccessProps = {
  targetId: string
  title: string
}

export const SearchQuickAccess = ({ targetId, title }: SearchQuickAccessProps) => {
  const hideSuggestionsAndFocusTarget = useHideSuggestionsAndFocus(targetId)

  // The focus is moved here: following the anchor would make the navigation remount the screen
  const skipToTarget = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    hideSuggestionsAndFocusTarget()
  }

  return <QuickAccess href={`#${targetId}`} title={title} onClick={skipToTarget} />
}
