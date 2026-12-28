import {
  contentfulIllustrationNames,
  contentfulIllustrationSources,
} from 'shared/illustrations/buildContentfulIllustrationUrl'
import {
  categoryButtonIllustrationNames,
  categoryButtonIllustrationSources,
} from 'shared/illustrations/categoryButtonIllustrations'
import {
  remoteIllustrationSources,
  remoteIllustrationUrls,
} from 'shared/illustrations/remoteIllustrations'

describe('bundled illustrations', () => {
  it.each(Object.keys(remoteIllustrationUrls))(
    'should bundle the screen illustration %s',
    (name) => {
      expect(remoteIllustrationSources).toHaveProperty([name], expect.anything())
    }
  )

  it.each(categoryButtonIllustrationNames)('should bundle the category illustration %s', (name) => {
    expect(categoryButtonIllustrationSources[name]).toEqual(expect.anything())
  })

  it.each(contentfulIllustrationNames)('should bundle the Contentful illustration %s', (name) => {
    expect(contentfulIllustrationSources[name]).toEqual(expect.anything())
  })
})
