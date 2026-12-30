import BottomSheet, {
  BottomSheetHandleProps,
  BottomSheetProps,
  BottomSheetView,
} from '@gorhom/bottom-sheet'
import { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'
import { useNavigation } from '@react-navigation/native'
import React, { Fragment, FunctionComponent, forwardRef, useMemo } from 'react'
import { IOScrollView } from 'react-native-intersection-observer'
import styled, { useTheme } from 'styled-components/native'

import { Referrals, UseNavigationType } from 'features/navigation/navigators/RootNavigator/types'
import { PlaylistType } from 'features/offer/enums'
import { VenueMapOfferPlaylist } from 'features/venueMap/components/VenueMapBottomSheet/VenueMapOfferPlaylist'
import { VenueMapPreview } from 'features/venueMap/components/VenueMapPreview/VenueMapPreview'
import { GeolocatedVenue } from 'features/venueMap/components/VenueMapView/types'
import { getVenueTags } from 'features/venueMap/helpers/getVenueTags/getVenueTags'
import { getDistance } from 'libs/location/getDistance'
import { useUserLocation, usePlace, useLocationMode } from 'libs/location/location.store'
import { parseActivity } from 'libs/parsers/activity'
import { Offer } from 'shared/offer/types'
import { Separator } from 'ui/designSystem/Separator/Separator'
import { getSpacing } from 'ui/theme'

interface VenueMapBottomSheetProps extends Omit<BottomSheetProps, 'children'> {
  onClose?: () => void
  venue?: GeolocatedVenue | null
  venueOffers?: Offer[] | null
  offersPlaylistType: PlaylistType | string
  analyticsFrom?: Referrals
}

export const VenueMapBottomSheet = forwardRef<BottomSheetMethods, VenueMapBottomSheetProps>(
  function VenueMapBottomSheet(
    {
      onClose,
      venue,
      venueOffers,
      offersPlaylistType,
      analyticsFrom = 'venueMap',
      ...bottomSheetProps
    },
    ref
  ) {
    const userLocation = useUserLocation()
    const selectedPlace = usePlace()
    const selectedLocationMode = useLocationMode()
    const { designSystem } = useTheme()
    const VENUE_THUMBNAIL_SIZE = designSystem.size.spacing['4xl']

    const distanceToVenue = getDistance(
      {
        lat: venue?._geoloc.lat,
        lng: venue?._geoloc.lng,
      },
      { userLocation, selectedPlace, selectedLocationMode }
    )
    const { navigate } = useNavigation<UseNavigationType>()

    const venueTags = useMemo(() => {
      if (!venue) {
        return []
      }
      const activityLabel = parseActivity(venue?.activity)
      return getVenueTags({ distance: distanceToVenue, venue_type: activityLabel })
    }, [venue, distanceToVenue])

    const offersPlaylist = useMemo(() => {
      if (!venue || !venueOffers?.length) return null

      const handlePressMore = () => navigate('Venue', { id: venue.venueId, from: analyticsFrom })
      return (
        <Fragment>
          <StyledView>
            <SeparatorContainer>
              <Separator />
            </SeparatorContainer>
          </StyledView>
          <IOScrollView>
            <VenueMapOfferPlaylist
              offers={venueOffers}
              onPressMore={handlePressMore}
              playlistType={offersPlaylistType}
              venueId={venue.venueId}
              analyticsFrom={analyticsFrom}
            />
          </IOScrollView>
        </Fragment>
      )
    }, [venueOffers, venue, offersPlaylistType, navigate, analyticsFrom])

    const venueMapPreview = useMemo(() => {
      if (venue) {
        const address = venue.postalCode ? `${venue.info}, ${venue.postalCode}` : venue.info
        const enableNavigate = venue.isPermanent

        return (
          <VenueMapPreview
            venueName={venue.label}
            onClose={onClose}
            iconSize={20}
            address={address}
            bannerUrl={venue.banner_url ?? ''}
            imageWidth={VENUE_THUMBNAIL_SIZE}
            imageHeight={VENUE_THUMBNAIL_SIZE}
            tags={venueTags}
            navigateTo={{ screen: 'Venue', params: { id: venue.venueId, from: analyticsFrom } }}
            noBorder
            testID="venueMapPreview"
            enableNavigate={enableNavigate}
            withRightArrow={enableNavigate}
            style={{ paddingHorizontal: designSystem.size.spacing.l }}
          />
        )
      }
      return null
    }, [
      venue,
      onClose,
      VENUE_THUMBNAIL_SIZE,
      venueTags,
      designSystem.size.spacing.l,
      analyticsFrom,
    ])

    return (
      <StyledBottomSheet
        ref={ref}
        index={-1}
        enablePanDownToClose
        handleComponent={HandleComponent}
        {...bottomSheetProps}>
        <StyledBottomSheetView>
          {venueMapPreview}
          {offersPlaylist}
        </StyledBottomSheetView>
      </StyledBottomSheet>
    )
  }
)

const StyledBottomSheetView = styled(BottomSheetView)(({ theme }) => ({
  backgroundColor: theme.designSystem.color.background.default,
  paddingTop: theme.designSystem.size.spacing.s,
  flex: 1,
}))

const StyledBottomSheet = styled(BottomSheet).attrs<BottomSheetProps>(({ theme }) => ({
  containerStyle: { zIndex: theme.zIndex.bottomSheet },
  backgroundStyle: { backgroundColor: theme.designSystem.color.background.default },
}))``

const SeparatorContainer = styled.View(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.l,
  marginBottom: theme.designSystem.size.spacing.m,
}))

const StyledView = styled.View({
  paddingHorizontal: 16,
})

const HANDLE_LENGTH = getSpacing(14)

const HandleComponent: FunctionComponent<BottomSheetHandleProps> = () => {
  return (
    <HandleContainer>
      <Handle />
    </HandleContainer>
  )
}

const HandleContainer = styled.View(({ theme }) => ({
  borderTopRightRadius: theme.designSystem.size.borderRadius.l,
  borderTopLeftRadius: theme.designSystem.size.borderRadius.l,
  backgroundColor: theme.designSystem.color.background.default,
  alignItems: 'center',
  paddingTop: 16,
  paddingBottom: 8,
}))

const Handle = styled.View(({ theme }) => {
  const HANDLE_STROKE = theme.designSystem.size.spacing.xs
  return {
    width: HANDLE_LENGTH,
    height: HANDLE_STROKE,
    backgroundColor: theme.designSystem.color.border.subtle,
  }
})
