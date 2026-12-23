import React from 'react'

import { MarketingBlockHighlight } from 'features/home/components/modules/marketing/MarketingBlockHighlight'
import { render, screen, userEvent } from 'tests/utils/web'

jest.mock('libs/firebase/analytics/analytics')

describe('MarketingBlockHighlight on web', () => {
  it('should have a single tab stop on the block', async () => {
    const user = userEvent.setup()
    render(
      <React.Fragment>
        <MarketingBlockHighlight title="Bloc marketing" homeId="homeId" moduleId="moduleId" />
        <button aria-label="Next" />
      </React.Fragment>
    )

    await user.tab()

    expect(screen.getByRole('link')).toHaveFocus()

    await user.tab()

    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus()
  })
})
