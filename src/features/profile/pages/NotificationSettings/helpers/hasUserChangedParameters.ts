import { NotificationsSettingsState } from 'features/profile/types'
import { UserProfile } from 'features/share/types'
import { getValidSubscriptionThemes } from 'features/subscription/helpers/getValidSubscriptionThemes'
import { SubscriptionTheme } from 'features/subscription/types'

export const hasUserChangedSubscriptions = ({
  currentSubscriptions,
  stateSubscriptions,
}: {
  currentSubscriptions: string[]
  stateSubscriptions: SubscriptionTheme[]
}) => {
  const validCurrentSubscriptions = getValidSubscriptionThemes(currentSubscriptions)
  return !(
    stateSubscriptions.length === validCurrentSubscriptions.length &&
    stateSubscriptions.every((theme: SubscriptionTheme) =>
      validCurrentSubscriptions.includes(theme)
    )
  )
}

export const hasUserChangedParameters = ({
  user,
  state,
}: {
  user?: UserProfile
  state: NotificationsSettingsState
}): boolean => {
  if (!user?.subscriptions?.subscribedThemes) return false

  return (
    user.subscriptions.marketingEmail !== !!state.allowEmails ||
    user.subscriptions.marketingPush !== !!state.allowPush ||
    hasUserChangedSubscriptions({
      currentSubscriptions: user.subscriptions.subscribedThemes,
      stateSubscriptions: state.themePreferences,
    })
  )
}
