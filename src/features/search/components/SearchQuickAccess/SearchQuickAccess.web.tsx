import React from 'react'

import { useHideSuggestionsAndFocus } from 'features/search/helpers/useHideSuggestionsAndFocus'
import { QuickAccess } from 'ui/web/link/QuickAccess'

type SearchQuickAccessProps = {
  targetId: string
  title: string
}

export const SearchQuickAccess = ({ targetId, title }: SearchQuickAccessProps) => {
  const skipToTarget = useHideSuggestionsAndFocus(targetId)

  return <QuickAccess href={`#${targetId}`} title={title} onClick={skipToTarget} />
}
