import {
  OFFER_RESPONSE_SNAPSHOT,
  OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA,
  OFFER_RESPONSE_SNAPSHOT_WITH_VENUE_NULL_METADATA,
  TEST_HTML,
  VENUE_WITH_BANNER_RESPONSE_SNAPSHOT,
} from '../../../tests/constants'
import { ENTITY_MAP, EntityKeys } from '../../services/entities/types'
import { replaceHtmlMetas } from '../metas'
import { env } from '../../libs/environment/serverEnv'
import { logger } from '../logging'

const mockEntityMap = ENTITY_MAP
const mockOfferResponse = OFFER_RESPONSE_SNAPSHOT
const mockOfferResponseWithDangerousMetadata = OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA
const mockOfferResponseWithVenueNullMetadata = OFFER_RESPONSE_SNAPSHOT_WITH_VENUE_NULL_METADATA
const mockVenueResponse = VENUE_WITH_BANNER_RESPONSE_SNAPSHOT
const INTERNAL_SERVER_ERROR_STATUS_CODE = 502

jest.mock('../logging', () => jest.requireMock('../__mocks__/logging'))

jest.mock('../../services/apiClient', () => ({
  apiClient: async (type: EntityKeys, id: number) => {
    if (
      mockEntityMap[type].API_MODEL_NAME === 'offer' &&
      id !== INTERNAL_SERVER_ERROR_STATUS_CODE
    ) {
      if (id === mockOfferResponseWithDangerousMetadata.id) {
        return mockOfferResponseWithDangerousMetadata
      }
      if (id === mockOfferResponseWithVenueNullMetadata.id) {
        return mockOfferResponseWithVenueNullMetadata
      }
      return mockOfferResponse
    } else if (mockEntityMap[type].API_MODEL_NAME === 'venue') {
      return mockVenueResponse
    }
    throw new Error(`Wrong status code: ${INTERNAL_SERVER_ERROR_STATUS_CODE}`)
  },
}))

describe('metas utils', () => {
  it(`should replace meta for offer`, async () => {
    const newHtml = await replaceHtmlMetas(
      TEST_HTML,
      `/offre/${OFFER_RESPONSE_SNAPSHOT.id}`,
      'offre' as EntityKeys,
      OFFER_RESPONSE_SNAPSHOT.id
    )
    expect(newHtml).toMatchSnapshot()
  })

  it(`should replace meta for venue`, async () => {
    const newHtml = await replaceHtmlMetas(
      TEST_HTML,
      `/lieu/${VENUE_WITH_BANNER_RESPONSE_SNAPSHOT.id}`,
      'lieu' as EntityKeys,
      VENUE_WITH_BANNER_RESPONSE_SNAPSHOT.id
    )
    expect(newHtml).toMatchSnapshot()
  })

  it('should not let metadata break out of the json-ld script tag', async () => {
    const html = await replaceHtmlMetas(
      TEST_HTML,
      `/offre/${OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA.id}`,
      'offre' as EntityKeys,
      OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA.id
    )

    expect(html.match(/<script/g)).toHaveLength(1)
    expect(html).not.toContain('alert("you have been')
  })

  it('should keep metadata values intact in json-ld', async () => {
    const html = await replaceHtmlMetas(
      TEST_HTML,
      `/offre/${OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA.id}`,
      'offre' as EntityKeys,
      OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA.id
    )
    const jsonLd = html.match(/<script type="application\/ld\+json">(.*)<\/script>/)?.[1]

    expect(JSON.parse(jsonLd ?? '')).toEqual(
      OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA.metadata
    )
  })

  it('should encode metadata in meta tags', async () => {
    const html = await replaceHtmlMetas(
      TEST_HTML,
      `/offre/${OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA.id}`,
      'offre' as EntityKeys,
      OFFER_RESPONSE_SNAPSHOT_WITH_DANGEROUS_METADATA.id
    )

    expect(html).toContain(
      '&lt;/script&gt;&lt;script&gt;alert(&quot;you have been pranked&quot;)&lt;/script&gt;'
    )
  })

  it('should not break when venue meta have null values', async () => {
    await expect(
      replaceHtmlMetas(
        TEST_HTML,
        `/offre/${OFFER_RESPONSE_SNAPSHOT_WITH_VENUE_NULL_METADATA.id}`,
        'offre' as EntityKeys,
        OFFER_RESPONSE_SNAPSHOT_WITH_VENUE_NULL_METADATA.id
      )
    ).resolves.not.toThrow()
  })

  it(`should return basic html in case of apiClient throwing ${INTERNAL_SERVER_ERROR_STATUS_CODE} status code`, async () => {
    const html = await replaceHtmlMetas(
      TEST_HTML,
      `/offre/${INTERNAL_SERVER_ERROR_STATUS_CODE}`,
      'offre' as EntityKeys,
      INTERNAL_SERVER_ERROR_STATUS_CODE
    )

    expect(html).toEqual(TEST_HTML)
    expect(logger.error).toHaveBeenCalledWith(new Error(`Wrong status code: 502`))
  })
})
