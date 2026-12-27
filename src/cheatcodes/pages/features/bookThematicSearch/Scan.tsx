import React from 'react'
import { G, Path } from 'react-native-svg'
import styled from 'styled-components/native'

import { AccessibleSvg } from 'ui/svg/AccessibleSvg'
import { AccessibleIcon } from 'ui/svg/icons/types'

// Scan by Iconsax (https://github.com/lusaxweb/iconsax), MIT License
const ScanSvg = ({ color, size, accessibilityLabel, testID }: AccessibleIcon) => {
  const strokeProps = {
    stroke: color,
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const

  return (
    <AccessibleSvg
      width={size}
      height={size}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      viewBox="0 0 24 24"
      fill="none">
      <Path d="M2 9V6.5C2 4.01 4.01 2 6.5 2H9" {...strokeProps} />
      <Path d="M15 2H17.5C19.99 2 22 4.01 22 6.5V9" {...strokeProps} />
      <Path d="M22 16V17.5C22 19.99 19.99 22 17.5 22H16" {...strokeProps} />
      <Path d="M9 22H6.5C4.01 22 2 19.99 2 17.5V15" {...strokeProps} />
      <G opacity={0.4}>
        <Path
          d="M17 9.5V14.5C17 16.5 16 17.5 14 17.5H10C8 17.5 7 16.5 7 14.5V9.5C7 7.5 8 6.5 10 6.5H14C16 6.5 17 7.5 17 9.5Z"
          {...strokeProps}
        />
        <Path d="M19 12H5" {...strokeProps} />
      </G>
    </AccessibleSvg>
  )
}

export const Scan = styled(ScanSvg).attrs(({ color, size, theme }) => ({
  color: color ?? theme.designSystem.color.icon.default,
  size: size ?? theme.designSystem.size.icon.l,
}))``
