import { HotUpdater } from '@hot-updater/react-native'

import { isPreviewEnvironment } from 'features/preview/helpers/isPreviewEnvironment'
import { isPreviewTicketChannel } from 'features/preview/helpers/isPreviewTicketChannel'

export const readProfileVersionLabel = (version: string) => {
  if (!isPreviewEnvironment()) return version

  const channel = HotUpdater.getChannel()
  if (isPreviewTicketChannel(channel)) return channel

  return version
}
