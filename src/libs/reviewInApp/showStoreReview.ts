import InAppReview from 'react-native-in-app-review'

import { eventMonitoring } from 'libs/monitoring/services'
import { appendHistory } from 'libs/reviewInApp/reviewHistory'
import { ReviewTriggerSource } from 'libs/reviewInApp/types'

// Rejected by react-native-in-app-review on iOS when no scene is foreground active: the prompt was not shown
const IOS_SCENE_NOT_FOUND_ERROR_CODE = '25'

const isIosSceneNotFoundError = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === IOS_SCENE_NOT_FOUND_ERROR_CODE

export const showStoreReview = async (source: ReviewTriggerSource) => {
  try {
    await InAppReview.RequestInAppReview()
  } catch (error) {
    if (isIosSceneNotFoundError(error)) return
    eventMonitoring.captureException(error, { extra: { source, trigger: 'in_app_review' } })
  }
  await appendHistory(Date.now())
}
