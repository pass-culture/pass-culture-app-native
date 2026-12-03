type DatedStock = {
  id: number
  beginningDatetime?: string | null
}

export const getStockIdAtDate = (stocks: DatedStock[], date: Date) =>
  stocks.find(
    ({ beginningDatetime }) =>
      beginningDatetime != null && new Date(beginningDatetime).getTime() === date.getTime()
  )?.id
