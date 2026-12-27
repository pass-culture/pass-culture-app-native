import React from 'react'
import { StyleSheet } from 'react-native'
import { Path } from 'react-native-svg'

import { AccessibleSvg } from 'ui/svg/AccessibleSvg'

const SCRIM_COLOR = 'rgba(0, 0, 0, 0.55)'

export type ScrimHole = {
  x: number
  y: number
  width: number
  height: number
  radius: number
}

type Props = {
  width: number
  height: number
  hole?: ScrimHole
}

export const ScrimMask = ({ width, height, hole }: Props) => {
  if (width <= 0 || height <= 0) return null

  return (
    <AccessibleSvg
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
      pointerEvents="none">
      <Path
        fill={SCRIM_COLOR}
        fillRule="evenodd"
        d={`M0 0 H${width} V${height} H0 Z ${holePath(hole)}`}
      />
    </AccessibleSvg>
  )
}

const holePath = (hole?: ScrimHole) => {
  if (!hole) return ''
  const radius = Math.min(hole.radius, hole.width / 2, hole.height / 2)
  const right = hole.x + hole.width
  const bottom = hole.y + hole.height
  return [
    `M${hole.x + radius} ${hole.y}`,
    `H${right - radius}`,
    `A${radius} ${radius} 0 0 1 ${right} ${hole.y + radius}`,
    `V${bottom - radius}`,
    `A${radius} ${radius} 0 0 1 ${right - radius} ${bottom}`,
    `H${hole.x + radius}`,
    `A${radius} ${radius} 0 0 1 ${hole.x} ${bottom - radius}`,
    `V${hole.y + radius}`,
    `A${radius} ${radius} 0 0 1 ${hole.x + radius} ${hole.y}`,
    'Z',
  ].join(' ')
}
