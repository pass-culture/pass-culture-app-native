import { redirectToUrl } from 'features/navigation/helpers/redirectToUrl'

describe('redirectToUrl', () => {
  const mockAssign = jest.fn()

  beforeAll(() => {
    Object.defineProperty(globalThis.window, 'location', {
      value: { assign: mockAssign },
      configurable: true,
    })
  })

  afterAll(() => {
    Reflect.deleteProperty(globalThis.window, 'location')
  })

  it('should load the given url', () => {
    redirectToUrl('https://example.com/page')

    expect(mockAssign).toHaveBeenCalledWith('https://example.com/page')
  })
})
