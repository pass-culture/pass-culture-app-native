import React from 'react'
import { View } from 'react-native'

import { act, render, screen } from 'tests/utils/web'

import { useMainFocusVisible } from './useMainFocusVisible'

const MainWithFocusOutline = () => {
  const { isMainFocusVisible, mainFocusProps } = useMainFocusVisible()
  return (
    <View testID="main" tabIndex={-1} {...mainFocusProps}>
      <button aria-label="Contenu" />
      {isMainFocusVisible ? <View testID="main-focus-outline" /> : null}
    </View>
  )
}

describe('useMainFocusVisible', () => {
  it('should show the focus outline when main itself receives the focus', () => {
    render(<MainWithFocusOutline />)

    act(() => screen.getByTestId('main').focus())

    expect(screen.getByTestId('main-focus-outline')).toBeInTheDocument()
  })

  it('should not show the focus outline when a descendant of main receives the focus', () => {
    render(<MainWithFocusOutline />)

    act(() => screen.getByRole('button', { name: 'Contenu' }).focus())

    expect(screen.queryByTestId('main-focus-outline')).not.toBeInTheDocument()
  })

  it('should hide the focus outline when the focus moves from main to a descendant', () => {
    render(<MainWithFocusOutline />)
    act(() => screen.getByTestId('main').focus())

    act(() => screen.getByRole('button', { name: 'Contenu' }).focus())

    expect(screen.queryByTestId('main-focus-outline')).not.toBeInTheDocument()
  })
})
