import React from 'react'

import { CookiesDetails } from 'features/cookies/pages/CookiesDetails'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, checkAccessibilityFor, render, screen } from 'tests/utils/web'

jest.mock('queries/profile/usePatchProfileMutation')

// Fix the error "IDs used in ARIA and labels must be unique (duplicate-id-aria)" because the UUIDV4 mock return "testUuidV4"
jest.mock('uuid', () => {
  let value = 0
  return {
    v1: jest.fn(),
    v4: jest.fn(() => value++),
  }
})

jest.mock('libs/firebase/analytics/analytics')

jest.mock('ui/components/anchor/AnchorContext', () => ({
  useScrollToAnchor: jest.fn,
  useRegisterAnchor: jest.fn,
}))

describe('<CookiesDetails/>', () => {
  describe('Accessibility', () => {
    it('should not have basic accessibility issues', async () => {
      const { container } = render(
        reactQueryProviderHOC(
          <CookiesDetails
            settingsCookiesChoice={{
              marketing: false,
              performance: false,
              customization: false,
              video: false,
            }}
            setSettingsCookiesChoice={jest.fn()}
          />
        )
      )

      await act(async () => {
        const results = await checkAccessibilityFor(container)

        expect(results).toHaveNoViolations()
      })
    })

    it('should structure headings without skipping levels', async () => {
      render(
        reactQueryProviderHOC(
          <CookiesDetails
            settingsCookiesChoice={{
              marketing: false,
              performance: false,
              customization: false,
              video: false,
            }}
            setSettingsCookiesChoice={jest.fn()}
          />
        )
      )

      const headings = await screen.findAllByRole('heading')
      const levels = headings.map((heading) =>
        Number(heading.getAttribute('aria-level') ?? heading.tagName.slice(1))
      )
      const levelJumps = levels.slice(1).map((level, index) => level - (levels[index] ?? 0))

      expect(levels[0]).toBe(2)
      expect(Math.max(...levelJumps)).toBeLessThanOrEqual(1)
    })
  })
})
