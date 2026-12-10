import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'
import { expect, waitFor, within } from 'storybook/test'

import { getSpacing } from 'ui/theme'

import { FADE_IN_DURATION, Tooltip } from './Tooltip'

const TOOLTIP_WIDTH = getSpacing(58)

const meta: Meta<typeof Tooltip> = {
  title: 'ui/Tooltip',
  component: Tooltip,
}
export default meta

type Story = StoryObj<typeof Tooltip>

export const Default: Story = {
  name: 'Tooltip',
  render: (props) => <Tooltip {...props} />,
  args: {
    label: 'Configure ta position et découvre les offres dans la zone géographique de ton choix.',
    isVisible: true,
    style: { width: TOOLTIP_WIDTH },
  },
  // Wait for the JS fade-in to finish, otherwise the a11y check sees a semi-transparent tooltip (color-contrast).
  // Opacity is already 1 before the fade-in starts, so we first wait for the fade-in duration.
  play: async ({ canvasElement }) => {
    const tooltip = await within(canvasElement).findByRole('tooltip')
    await new Promise((resolve) => setTimeout(resolve, FADE_IN_DURATION))
    await waitFor(() => expect(getComputedStyle(tooltip).opacity).toBe('1'))
  },
}
