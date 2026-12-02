import { useOffersStocksSpecialEventQuery } from 'features/offer/queries/useOffersStocksSpecialEventQuery'
import { selectOfferStock } from 'queries/offer/selectors/selectOfferStock'

export const useOfferStockScreeningFeaturesQuery = (
  offerId: number | undefined,
  stockId: number | undefined,
  { enabled }: { enabled: boolean }
) =>
  useOffersStocksSpecialEventQuery(
    { offerIds: typeof offerId === 'number' ? [offerId] : [] },
    {
      enabled: enabled && typeof offerId === 'number',
      select: selectOfferStock(stockId),
    }
  )
