import { handlePreviewInstallFromDeeplink } from 'features/preview/handlePreviewInstallFromDeeplink'
import { PreviewInstallReport } from 'features/preview/helpers/previewDebugInfo'

type ResolvePreviewInstallForModalParams = {
  channel?: string
  fingerprint?: string
  downloadUrl?: string
  onReloaded: () => void
  onMismatch: () => void
  onReport: (report: PreviewInstallReport) => void
}

export const resolvePreviewInstallForModal = async ({
  channel,
  fingerprint,
  downloadUrl,
  onReloaded,
  onMismatch,
  onReport,
}: ResolvePreviewInstallForModalParams) => {
  const result = await handlePreviewInstallFromDeeplink({
    channel,
    fingerprint,
    downloadUrl,
  })

  if (result.status === 'mismatch') {
    onMismatch()
    return
  }

  if (result.status === 'reloaded') {
    onReloaded()
    return
  }

  onReport(
    result.status === 'up_to_date'
      ? { debug: result.debug }
      : { debug: result.debug, message: result.message }
  )
}
