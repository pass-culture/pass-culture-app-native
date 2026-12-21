import React from 'react'

import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'

interface Props {
  relatedInputId?: string
  children: React.ReactNode
}
export const ErrorMessage: React.FC<Props> = (props) => {
  return (
    <div role={AccessibilityRole.ALERT} id={props.relatedInputId}>
      {props.children}
    </div>
  )
}
