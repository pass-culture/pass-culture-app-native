import mockDate from 'mockdate'
import React from 'react'

import {
  ThematicHighlightModule,
  ThematicHighlightModuleProps,
} from 'features/home/components/modules/ThematicHighlightModule'
import { formattedThematicHighlightModule } from 'features/home/fixtures/homepage.fixture'
import { asSearchId } from 'libs/analytics/helpers/logViewItem'
import { analytics } from 'libs/analytics/provider'
import { render, screen, userEvent } from 'tests/utils'

jest.useFakeTimers()
const CURRENT_DATE = new Date('2020-12-01T00:00:00.000Z')
mockDate.set(CURRENT_DATE)

const baseThematicHighlightModule = {
  ...formattedThematicHighlightModule,
  homeEntryId: '6nVZ7vaaOM8qOO7wqduuo1',
}

describe('ThematicHighlightModule', () => {
  const { id, toThematicHomeEntryId, homeEntryId } = baseThematicHighlightModule

  it('should log HighlightBlockClicked event when pressing', async () => {
    renderThematicHighlightModule({ index: 0, ...baseThematicHighlightModule })
    const thematicHighlightModule = screen.getByText(baseThematicHighlightModule.title)

    await userEvent.press(thematicHighlightModule)

    expect(analytics.logHighlightBlockClicked).toHaveBeenNthCalledWith(1, {
      moduleId: id,
      entryId: homeEntryId,
      toEntryId: toThematicHomeEntryId,
    })
  })

  it('should include the search context when logging a highlight click', async () => {
    renderThematicHighlightModule({
      index: 0,
      ...baseThematicHighlightModule,
      trackingOrigin: 'search',
      trackingOriginId: asSearchId('search-id'),
    })

    await userEvent.press(screen.getByText(baseThematicHighlightModule.title))

    expect(analytics.logHighlightBlockClicked).toHaveBeenNthCalledWith(1, {
      moduleId: id,
      entryId: 'search-id',
      toEntryId: toThematicHomeEntryId,
      from: 'search',
    })
  })
})

const renderThematicHighlightModule = (props: ThematicHighlightModuleProps) => {
  return render(<ThematicHighlightModule {...props} />)
}
