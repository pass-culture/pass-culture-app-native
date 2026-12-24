import { env } from 'libs/environment/env'
import {
  buildContentfulIllustrationUrl,
  isContentfulIllustrationName,
} from 'shared/illustrations/buildContentfulIllustrationUrl'

describe('buildContentfulIllustrationUrl', () => {
  it('builds an illustration URL from a Contentful illustration name', () => {
    expect(buildContentfulIllustrationUrl('museum')).toBe(
      `${env.ILLUSTRATIONS_BASE_URL}/museum.png`
    )
  })
})

describe('isContentfulIllustrationName', () => {
  it.each(['museum', 'media&press'])('accepts the illustration name %s', (value) => {
    expect(isContentfulIllustrationName(value)).toBe(true)
  })

  it.each(['newTheme', 'Museum', '../museum', ''])('rejects the unknown value "%s"', (value) => {
    expect(isContentfulIllustrationName(value)).toBe(false)
  })
})
