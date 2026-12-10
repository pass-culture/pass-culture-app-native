import { AdjustEvents } from 'shared/adjust/adjustEvents'

// An event token is created in the Adjust dashboard. The SDK sends any non empty string, and the app then marks the
// event as sent: a placeholder token would lose the event for good on every installation.
describe('AdjustEvents', () => {
  it.each(Object.entries(AdjustEvents))(
    'should have an Adjust event token for %s',
    (_name, token) => {
      expect(token).toMatch(/^[a-z0-9]{6}$/)
    }
  )
})
