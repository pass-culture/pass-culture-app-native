import type { Meta } from '@storybook/react-vite'
import React, { type ComponentProps } from 'react'

import { VerticalUl } from 'ui/components/Ul'
import { VariantsTemplate, type Variants, type VariantsStory } from 'ui/storybook/VariantsTemplate'

import { BulletListItem } from './BulletListItem'

const meta: Meta<typeof BulletListItem> = {
  title: 'UI/BulletListItem',
  component: BulletListItem,
}
export default meta

const variantConfig: Variants<typeof BulletListItem> = [
  {
    label: 'BulletListItem default',
    props: { text: 'List item' },
  },
  {
    label: 'BulletListItem with spacing',
    props: { text: 'List item with spacing', spacing: 3 },
  },
  {
    label: 'BulletListItem with nested list',
    props: { text: 'List item', nestedListTexts: ['First item', 'Second item', 'Third item'] },
  },
]

// Each variant gets its own list so the separators between variants stay outside of the <ul>
const BulletListItemInList = (props: ComponentProps<typeof BulletListItem>) => (
  <VerticalUl>
    <BulletListItem {...props} />
  </VerticalUl>
)

export const Template: VariantsStory<typeof BulletListItem> = {
  name: 'BulletListItem',
  render: (props) => (
    <VariantsTemplate
      variants={variantConfig}
      Component={BulletListItemInList}
      defaultProps={props}
    />
  ),
}
