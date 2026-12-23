import React from 'react'
import { Text } from 'react-native'

import { checkAccessibilityFor, render, screen, within } from 'tests/utils/web'

import { Accordion } from './Accordion'

describe('Accordion on web', () => {
  it.each([
    ['h2', 2],
    ['h3', 3],
    ['h4', 4],
  ] as const)('renders an accessible %s heading around the button', async (headingLevel, level) => {
    const { container } = render(
      <Accordion title="Accordion title" headingLevel={headingLevel}>
        <Text>Accordion content</Text>
      </Accordion>
    )

    const heading = screen.getByRole('heading', { level })

    expect(within(heading).getByRole('button', { name: 'Accordion title' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    expect(await checkAccessibilityFor(container)).toHaveNoViolations()
  })

  it('is not a heading when no heading level is given', () => {
    render(
      <Accordion title="Accordion title">
        <Text>Accordion content</Text>
      </Accordion>
    )

    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Accordion title' })).toBeInTheDocument()
  })
})
