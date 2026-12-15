import React from 'react'

import { getCategoryByContentfulHomeId } from 'libs/contentful/contentfulHomeIdByCategory'
import { SubcategoryButtonListWrapper } from 'ui/components/buttons/SubcategoryButton/SubcategoryButtonListWrapper'

type SubcategoryListProps = {
  title: string
  homeEntryId: string
  trackingOrigin?: 'home' | 'search'
}

export const SubcategoryListModule = ({
  title,
  homeEntryId,
  trackingOrigin = 'home',
}: SubcategoryListProps) => {
  const offerCategory = getCategoryByContentfulHomeId(homeEntryId)

  if (trackingOrigin !== 'search' || !offerCategory) return null

  return <SubcategoryButtonListWrapper offerCategory={offerCategory} title={title} />
}
