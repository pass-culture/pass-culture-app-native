import React from 'react'

import { SubcategoriesResponseModelv2 } from 'api/gen'
import { formattedBusinessModule } from 'features/home/fixtures/homepage.fixture'
import { GenericHome } from 'features/home/pages/GenericHome'
import { subcategoriesDataTest } from 'libs/subcategories/fixtures/subcategoriesResponse'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen } from 'tests/utils/web'
import { Typo } from 'ui/theme'

jest.mock('libs/network/NetInfoWrapper')

jest.mock('features/home/api/useShowSkeleton', () => ({
  useShowSkeleton: jest.fn(() => false),
}))

jest.mock('libs/firebase/analytics/analytics')

describe('<GenericHome />', () => {
  beforeEach(() => {
    mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', subcategoriesDataTest)
  })

  it('should render the main landmark and the accessibility footer by default', async () => {
    renderGenericHome()

    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(await screen.findByRole('contentinfo')).toBeInTheDocument()
  })

  it('should render neither the main landmark nor the accessibility footer when already inside a main landmark', async () => {
    renderGenericHome({ isInsideMainLandmark: true })

    expect(await screen.findByText('Header')).toBeInTheDocument()
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })
})

const renderGenericHome = ({ isInsideMainLandmark }: { isInsideMainLandmark?: boolean } = {}) =>
  render(
    reactQueryProviderHOC(
      <GenericHome
        modules={[formattedBusinessModule]}
        Header={<Typo.Title1>Header</Typo.Title1>}
        trackingOrigin="search"
        homeId="fakeEntryId"
        isInsideMainLandmark={isInsideMainLandmark}
      />
    )
  )
