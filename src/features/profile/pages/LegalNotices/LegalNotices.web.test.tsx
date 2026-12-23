import React from 'react'

import { checkAccessibilityFor, render, screen, within } from 'tests/utils/web'

import { LegalNotices } from './LegalNotices'

jest.mock('libs/firebase/analytics/analytics')

describe('LegalNotices', () => {
  it('should not have basic accessibility issues', async () => {
    const { container } = render(<LegalNotices />)
    const results = await checkAccessibilityFor(container)

    expect(results).toHaveNoViolations()
  })

  it('should render the links to the legal documents as a list', () => {
    render(<LegalNotices />)

    const legalDocumentsList = screen.getByRole('list')

    expect(within(legalDocumentsList).getAllByRole('listitem')).toHaveLength(3)
    expect(within(legalDocumentsList).getByText('Conditions Générales d’Utilisation')).toBeVisible()
    expect(within(legalDocumentsList).getByText('Charte des données personnelles')).toBeVisible()
    expect(
      within(legalDocumentsList).getByText('Charte d’utilisation et de bonne conduite')
    ).toBeVisible()
  })
})
