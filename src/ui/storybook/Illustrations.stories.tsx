import { StoryFn } from '@storybook/react-vite'
import React from 'react'

import { SearchCategoriesIllustrations } from 'features/search/enums'
import { AssetGridTemplate as Illustrations } from 'ui/storybook/AssetGridTemplate'
import {
  DetailedAchievementIllustrations,
  SimpleAchievementIllustrations,
  BasicsIllustrations,
} from 'ui/storybook/illustrationsExports'

export default {
  title: 'Fondations/Illustrations',
  parameters: {
    a11y: {
      // Disabled this rule because we use SvgIdentifier for all Illustration linearGradient id
      options: { rules: { 'duplicate-id': { enabled: false } } },
    },
  },
}

const illustrationSets = [
  {
    title: 'BasicsIllustrations',
    icons: BasicsIllustrations,
  },
  {
    title: 'SearchCategoriesIllustrations',
    icons: SearchCategoriesIllustrations,
  },
  {
    title: 'Simple Achievement Illustrations',
    icons: SimpleAchievementIllustrations,
  },
  {
    title: 'Detailed Achievement Illustrations',
    icons: DetailedAchievementIllustrations,
  },
]

const Template: StoryFn<typeof BasicsIllustrations> = () => (
  <React.Fragment>
    {illustrationSets.map((illustration) => (
      <Illustrations
        key={illustration.title}
        title={illustration.title}
        icons={illustration.icons}
        isIllustration
      />
    ))}
  </React.Fragment>
)

export const AllIllustrations = {
  name: 'Illustrations',
  render: Template,
}
