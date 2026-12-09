import { getStockIdAtDate } from './getStockIdAtDate'

const screeningDate = new Date('2026-11-02T18:30:00.000Z')

describe('getStockIdAtDate', () => {
  it('returns the id of the stock scheduled at the given date', () => {
    expect(
      getStockIdAtDate(
        [
          { id: 1, beginningDatetime: '2026-11-01T18:30:00.000Z' },
          { id: 2, beginningDatetime: screeningDate.toISOString() },
        ],
        screeningDate
      )
    ).toBe(2)
  })

  it('returns the first stock when several share the same date', () => {
    expect(
      getStockIdAtDate(
        [
          { id: 4, beginningDatetime: screeningDate.toISOString() },
          { id: 5, beginningDatetime: screeningDate.toISOString() },
        ],
        screeningDate
      )
    ).toBe(4)
  })

  it('returns undefined when no stock matches the date', () => {
    expect(
      getStockIdAtDate([{ id: 1, beginningDatetime: '2026-11-01T18:30:00.000Z' }], screeningDate)
    ).toBeUndefined()
  })

  it('ignores stocks without a beginning date', () => {
    expect(
      getStockIdAtDate(
        [
          { id: 1, beginningDatetime: null },
          { id: 2 },
          { id: 3, beginningDatetime: screeningDate.toISOString() },
        ],
        screeningDate
      )
    ).toBe(3)
  })

  it('returns undefined when there is no stock', () => {
    expect(getStockIdAtDate([], screeningDate)).toBeUndefined()
  })
})
