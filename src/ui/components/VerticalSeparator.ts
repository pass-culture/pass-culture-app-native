import styled from 'styled-components/native'

export const VerticalSeparator = styled.View<{ height?: number }>(({ theme, height }) => ({
  width: 1,
  backgroundColor: theme.designSystem.color.background.subtle,
  height: height ?? '100%',
}))
