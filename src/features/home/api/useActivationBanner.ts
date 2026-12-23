import { useEffect } from 'react'

import { BannerName } from 'api/gen'
import { HttpError } from 'api/HttpError'
import { useBannerQuery } from 'features/home/queries/useBannerQuery'
import { GeolocPermissionState } from 'libs/location/location'
import { useLocation } from 'libs/location/location.store'
import { eventMonitoring } from 'libs/monitoring/services'
import { useOverrideCreditActivationAmount } from 'shared/user/useOverrideCreditActivationAmount'

export type ActivationBanner = {
  title: string
  text?: string
  name?: BannerName
}

const defaultTitle = 'Débloque ton crédit pour bénéficier du pass Culture'

export const useActivationBanner = (): { banner: ActivationBanner } => {
  const { shouldBeOverriden, amount: overriddenAmount } = useOverrideCreditActivationAmount()
  const { permissionState } = useLocation()

  const isGeolocated = permissionState === GeolocPermissionState.GRANTED
  const { data, isError, error } = useBannerQuery(isGeolocated)

  useEffect(
    function reportBannerError() {
      if (isError && !(error instanceof HttpError)) eventMonitoring.captureException(error)
    },
    [error, isError]
  )

  if (shouldBeOverriden) {
    return {
      banner: {
        title: overriddenAmount ? `Débloque tes ${overriddenAmount}` : defaultTitle,
        text: data?.banner?.text,
        name: data?.banner?.name,
      },
    }
  }

  return {
    banner: {
      title: data?.banner?.title ?? defaultTitle,
      text: data?.banner?.text,
      name: data?.banner?.name,
    },
  }
}
