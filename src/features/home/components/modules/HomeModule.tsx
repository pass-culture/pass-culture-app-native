import React, { memo } from 'react'

import { ArtistHighlightingModule } from 'features/home/components/ArtistHighlightingModule/ArtistHighlightingModule'
import { ArtistPlaylistModule } from 'features/home/components/modules/ArtistPlaylistModule'
import { BusinessModule } from 'features/home/components/modules/business/BusinessModule'
import { CategoryListModule } from 'features/home/components/modules/categories/CategoryListModule'
import { HighlightOfferModule } from 'features/home/components/modules/HighlightOfferModule'
import { OffersModule } from 'features/home/components/modules/OffersModule'
import { RecommendationModule } from 'features/home/components/modules/RecommendationModule'
import { ThematicHighlightModule } from 'features/home/components/modules/ThematicHighlightModule'
import { TrendsModule } from 'features/home/components/modules/TrendsModule'
import { VenueMapModule } from 'features/home/components/modules/VenueMapModule'
import { VenuesModule } from 'features/home/components/modules/venues/VenuesModule'
import { VideoModule } from 'features/home/components/modules/video/VideoModule'
import { SearchId } from 'features/home/helpers/getHomeOrSearchViewItemOrigin'
import { HomepageModule, HomepageModuleType, ModuleData } from 'features/home/types'

const modules = {
  [HomepageModuleType.ArtistHighlightingModule]: ArtistHighlightingModule,
  [HomepageModuleType.ArtistPlaylistModule]: ArtistPlaylistModule,
  [HomepageModuleType.BusinessModule]: BusinessModule,
  [HomepageModuleType.CategoryListModule]: CategoryListModule,
  [HomepageModuleType.HighlightOfferModule]: HighlightOfferModule,
  [HomepageModuleType.OffersModule]: OffersModule,
  [HomepageModuleType.RecommendedOffersModule]: RecommendationModule,
  [HomepageModuleType.ThematicHighlightModule]: ThematicHighlightModule,
  [HomepageModuleType.TrendsModule]: TrendsModule,
  [HomepageModuleType.VenueMapModule]: VenueMapModule,
  [HomepageModuleType.VideoModule]: VideoModule,
  [HomepageModuleType.VenuesModule]: VenuesModule,
}

const UnmemoizedModule = ({
  item,
  index,
  homeEntryId,
  data,
  videoModuleId,
  trackingOrigin = 'home',
  trackingOriginId,
}: {
  item: HomepageModule
  index: number
  homeEntryId: string | undefined
  data?: ModuleData
  videoModuleId?: string
  trackingOrigin?: 'home' | 'search'
  trackingOriginId?: SearchId
}) => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const ComponentModule: any = modules[item.type]
  if (!ComponentModule) return null

  return (
    <ComponentModule
      {...item}
      homeEntryId={homeEntryId}
      index={index}
      moduleId={item.id}
      data={data}
      shouldShowModal={item.id === videoModuleId}
      trackingOrigin={trackingOrigin}
      trackingOriginId={trackingOriginId}
    />
  )
}

export const HomeModule = memo(UnmemoizedModule)
