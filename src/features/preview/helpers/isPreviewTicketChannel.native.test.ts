import { isPreviewTicketChannel } from 'features/preview/helpers/isPreviewTicketChannel'

describe('isPreviewTicketChannel', () => {
  it('should accept a pull request channel', () => {
    expect(isPreviewTicketChannel('PC-12345')).toBe(true)
  })

  it('should reject a channel that is not a pull request id', () => {
    expect(isPreviewTicketChannel('production')).toBe(false)
    expect(isPreviewTicketChannel(null)).toBe(false)
  })
})
