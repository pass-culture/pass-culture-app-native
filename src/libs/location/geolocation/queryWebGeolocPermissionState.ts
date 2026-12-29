// Some browsers don't support the Permissions API for geolocation, like WebKit based in-app browsers
// that reject the query with "NotSupportedError: Permissions::query does not support this API"
export const queryWebGeolocPermissionState = async (): Promise<PermissionState | undefined> => {
  try {
    const { state } = await navigator.permissions.query({ name: 'geolocation' })
    return state
  } catch {
    return undefined
  }
}
