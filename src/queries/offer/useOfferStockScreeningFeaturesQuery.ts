import { SubcategoryIdEnum } from 'api/gen'
import { useOffersStocksSpecialEventQuery } from 'features/offer/queries/useOffersStocksSpecialEventQuery'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { selectOfferStock } from 'queries/offer/selectors/selectOfferStock'

export const useOfferStockScreeningFeaturesQuery = (
  offerId: number | undefined,
  stockId: number | undefined,
  subcategoryId: SubcategoryIdEnum | undefined
) => {
  const enableSpecialEventScreenings = useFeatureFlag(
    RemoteStoreFeatureFlags.ENABLE_SPECIAL_EVENT_SCREENINGS
  )
  const shouldFetchScreeningFeatures =
    enableSpecialEventScreenings &&
    subcategoryId === SubcategoryIdEnum.SEANCE_CINE &&
    typeof offerId === 'number'

  return useOffersStocksSpecialEventQuery(
    { offerIds: shouldFetchScreeningFeatures ? [offerId] : [] },
    {
      enabled: shouldFetchScreeningFeatures,
      select: selectOfferStock(stockId),
    }
  )
}
