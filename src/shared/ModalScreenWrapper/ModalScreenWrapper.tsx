import React from 'react'
import { Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import styled from 'styled-components/native'
import { v4 as uuidv4 } from 'uuid'

export type ModalScreenWrapperProps = {
  title: string
  onClose: () => void
  children: (closeWithTransition: () => void, titleId: string) => React.ReactNode
  fullScreen?: boolean
  desktopMaxWidth?: number
  desktopMaxHeight?: number | string
  tabletMaxHeight?: number | string
  desktopVariant?: 'centered' | 'bottomRight'
}

export const ModalScreenWrapper = ({
  title,
  onClose,
  children,
  fullScreen: _fullScreen,
  desktopMaxWidth: _desktopMaxWidth,
  desktopMaxHeight: _desktopMaxHeight,
  tabletMaxHeight: _tabletMaxHeight,
  desktopVariant: _desktopVariant,
}: ModalScreenWrapperProps) => {
  const titleId = uuidv4()
  const { top } = useSafeAreaInsets()
  // On Android, the modal is displayed full screen behind the status bar (edge-to-edge)
  const topInset = Platform.OS === 'android' ? top : 0

  return (
    <Container accessibilityViewIsModal accessibilityLabel={title} topInset={topInset}>
      {children(onClose, titleId)}
    </Container>
  )
}

const Container = styled.View<{ topInset: number }>(({ theme, topInset }) => ({
  flex: 1,
  backgroundColor: theme.designSystem.color.background.default,
  paddingTop: topInset,
}))
