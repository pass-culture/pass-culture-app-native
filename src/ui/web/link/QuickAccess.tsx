import { MouseEvent } from 'react'

type QuickAccessProps = {
  href: string
  title: string
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}

export const QuickAccess = (_: QuickAccessProps) => null
