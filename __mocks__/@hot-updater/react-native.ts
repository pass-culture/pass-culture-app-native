import { ReactNode } from 'react'

const HotUpdater = {
  wrap: jest.fn(() => (app: ReactNode) => app),
  checkForUpdate: jest.fn(),
  getBundleId: jest.fn(() => undefined),
  getChannel: jest.fn(() => 'production'),
  getAppVersion: jest.fn(() => '1.0.0'),
  getFingerprintHash: jest.fn(() => null),
  isChannelSwitched: jest.fn(() => false),
  reload: jest.fn(),
  resetChannel: jest.fn(() => Promise.resolve(true)),
  updateBundle: jest.fn(),
}

export { HotUpdater }
export default HotUpdater
