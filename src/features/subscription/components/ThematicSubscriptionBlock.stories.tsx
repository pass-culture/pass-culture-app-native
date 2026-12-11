import { Meta } from '@storybook/react-vite'
import React from 'react'

import { SubscriptionTheme } from 'features/subscription/types'
import { VariantsTemplate, type Variants, type VariantsStory } from 'ui/storybook/VariantsTemplate'

import { ThematicSubscriptionBlock } from './ThematicSubscriptionBlock'

const meta: Meta<typeof ThematicSubscriptionBlock> = {
  title: 'Features/subscription/ThematicSubscriptionBlock',
  component: ThematicSubscriptionBlock,
}
export default meta

const variantConfig: Variants<typeof ThematicSubscriptionBlock> = [
  {
    label: 'ThematicSubscriptionBlock inactive',
    props: { thematic: SubscriptionTheme.CINEMA, isSubscribeButtonActive: false },
  },
  {
    label: 'ThematicSubscriptionBlock active',
    props: { thematic: SubscriptionTheme.MUSIQUE, isSubscribeButtonActive: true },
  },
]

export const Template: VariantsStory<typeof ThematicSubscriptionBlock> = {
  name: 'ThematicSubscriptionBlock',
  render: (props) => (
    <VariantsTemplate
      variants={variantConfig}
      Component={ThematicSubscriptionBlock}
      defaultProps={{ ...props }}
    />
  ),
}
