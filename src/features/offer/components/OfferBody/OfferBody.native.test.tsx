import * as reactNavigation from '@react-navigation/native'
import React, { ComponentProps } from 'react'

import {
  ArtistType,
  CategoryIdEnum,
  HomepageLabelNameEnumv2,
  NativeCategoryIdEnumv2,
  OfferResponse,
  OnlineOfflinePlatformChoicesEnum,
  SearchGroupNameEnumv2,
  SubcategoryIdEnum,
  SubcategoryIdEnumv2,
} from 'api/gen'
import { adviceVariantInfoFixture } from 'features/advices/fixtures/adviceVariantInfo.fixture'
import { OfferBody } from 'features/offer/components/OfferBody/OfferBody'
import { mockSubcategory, mockSubcategoryBook } from 'features/offer/fixtures/mockSubcategory'
import { offerResponseSnap } from 'features/offer/fixtures/offerResponse'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { GeoCoordinates } from 'libs/location/location'
import { defaultLocationState, locationActions, useLocation } from 'libs/location/location.store'
import { LocationMode } from 'libs/location/types'
import { SuggestedPlace } from 'libs/place/types'
import { Subcategory } from 'libs/subcategories/types'
import { deviceInfoStoreActions } from 'shared/store/deviceInfoStore'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent, waitFor } from 'tests/utils'

jest.mock('queries/subcategories/useSubcategoriesQuery')

const Kourou: SuggestedPlace = {
  label: 'Kourou',
  info: 'Guyane',
  type: 'street',
  geolocation: { longitude: -52.669736, latitude: 5.16186 },
}

let mockPosition: GeoCoordinates | null = { latitude: 90.4773245, longitude: 90.4773245 }

const setupLocation = () => {
  useLocation.setState(defaultLocationState)
  locationActions.setGeolocPosition(mockPosition)
  locationActions.setLocationMode(LocationMode.AROUND_ME)
  locationActions.setPlace(Kourou)
}

jest.mock('@react-navigation/native')
const mockNavigate = jest.fn()
jest.spyOn(reactNavigation, 'useNavigation').mockImplementation(() => ({
  navigate: mockNavigate,
}))

const useRouteSpy = jest.spyOn(reactNavigation, 'useRoute').mockReturnValue({
  key: '',
  name: '',
  params: { from: 'searchresults' },
})

jest.mock('libs/firebase/analytics/analytics')

jest.mock('ui/components/anchor/AnchorContext', () => ({
  useScrollToAnchor: jest.fn,
  useRegisterAnchor: jest.fn,
}))

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

jest.mock('features/trustedDevice/helpers/useDeviceMetrics', () => ({
  useDeviceMetrics: () => ({
    resolution: '1080x1920',
    screenZoomLevel: undefined,
    fontScale: 1.5,
  }),
}))

const user = userEvent.setup()

jest.useFakeTimers()

describe('<OfferBody />', () => {
  beforeEach(() => {
    mockPosition = { latitude: 90.4773245, longitude: 90.4773245 }
    setupLocation()
    deviceInfoStoreActions.setDeviceInfo({
      deviceId: 'device-id',
      source: 'iPhone 13',
      os: 'iOS',
    })
    setFeatureFlags()
  })

  describe('Tags section', () => {
    it('should display tags', async () => {
      renderOfferBody({})

      expect(await screen.findByText('Cinéma plein air')).toBeOnTheScreen()
    })

    it('should display vinyl tag', async () => {
      const offer: OfferResponse = {
        ...offerResponseSnap,
        subcategoryId: SubcategoryIdEnum.SUPPORT_PHYSIQUE_MUSIQUE_VINYLE,
        extraData: { musicType: 'Metal', musicSubType: 'Industrial' },
      }
      const subcategory: Subcategory = {
        id: SubcategoryIdEnumv2.SUPPORT_PHYSIQUE_MUSIQUE_VINYLE,
        categoryId: CategoryIdEnum.MUSIQUE_ENREGISTREE,
        appLabel: 'Vinyles et autres supports',
        searchGroupName: SearchGroupNameEnumv2.MUSIQUE,
        homepageLabelName: HomepageLabelNameEnumv2.MUSIQUE,
        isEvent: false,
        onlineOfflinePlatform: OnlineOfflinePlatformChoicesEnum.OFFLINE,
        nativeCategoryId: NativeCategoryIdEnumv2.VINYLES,
      }

      renderOfferBody({
        offer,
        subcategory,
      })

      expect(await screen.findByText('Metal')).toBeOnTheScreen()
      expect(screen.getByText('Industrial')).toBeOnTheScreen()
      expect(screen.getByText('Vinyles et autres supports')).toBeOnTheScreen()
    })
  })

  it('should display offer as a title', async () => {
    renderOfferBody({})

    expect(
      await screen.findByLabelText('Nom de l’offre\u00a0: Sous les étoiles de Paris - VF')
    ).toBeOnTheScreen()
  })

  it('should log ConsultOffer from deeplink if comming from deeplinks', async () => {
    useRouteSpy.mockReturnValueOnce({
      params: { from: 'deeplink', id: offerResponseSnap.id },
      key: '',
      name: '',
    })
    renderOfferBody({ offer: offerResponseSnap })

    await screen.findAllByText(offerResponseSnap.name)

    await waitFor(() =>
      expect(analytics.logConsultOffer).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          from: 'deeplink',
        })
      )
    )
  })

  it('should display prices', async () => {
    renderOfferBody({})

    expect(await screen.findByText('5,00 €')).toBeOnTheScreen()
  })

  it('should not display prices when the offer is free', async () => {
    const offerFree: OfferResponse = {
      ...offerResponseSnap,
      stocks: [
        {
          id: 118929,
          beginningDatetime: '2021-01-04T13:30:00',
          price: 0,
          isBookable: true,
          isExpired: false,
          isForbiddenToUnderage: false,
          isSoldOut: false,
          features: [],
        },
      ],
    }

    renderOfferBody({ offer: offerFree })

    await screen.findAllByText(offerFree.name)

    expect(screen.queryByText('5,00 €')).not.toBeOnTheScreen()
  })

  describe('Venue button section & Summary info section', () => {
    it('should display both section when this is not a cinema offer', async () => {
      const subcategory: Subcategory = {
        ...mockSubcategory,
        categoryId: CategoryIdEnum.LIVRE,
      }
      renderOfferBody({ subcategory })

      expect(
        await screen.findByTestId('Accéder à la page du lieu PATHE BEAUGRENELLE')
      ).toBeOnTheScreen()
      expect(screen.getByText('Duo')).toBeOnTheScreen()
    })

    it('should not display both section', async () => {
      const offer: OfferResponse = {
        ...offerResponseSnap,
        isDuo: false,
        venue: {
          ...offerResponseSnap.venue,
          isPermanent: false,
        },
      }

      renderOfferBody({ offer })

      await screen.findAllByText(offer.name)

      expect(
        screen.queryByTestId('Accéder à la page du lieu PATHE BEAUGRENELLE')
      ).not.toBeOnTheScreen()
      expect(screen.queryByText('Duo')).not.toBeOnTheScreen()
    })

    it('should not display top separator between this two section', async () => {
      const offer: OfferResponse = {
        ...offerResponseSnap,
        isDuo: false,
        venue: {
          ...offerResponseSnap.venue,
          isPermanent: false,
        },
      }
      renderOfferBody({ offer })

      await screen.findAllByText(offer.name)

      expect(
        screen.queryByTestId('topSeparator', { includeHiddenElements: true })
      ).not.toBeOnTheScreen()
    })

    it('should display top separator above summary info list when venue button is not displayed', async () => {
      const offerWithoutPermanentVenue: OfferResponse = {
        ...offerResponseSnap,
        venue: {
          ...offerResponseSnap.venue,
          isPermanent: false,
        },
      }
      renderOfferBody({ offer: offerWithoutPermanentVenue })

      expect(
        await screen.findByTestId('topSeparator', { includeHiddenElements: true })
      ).toBeOnTheScreen()
    })

    it('should not display top separator when there are no summaryInfo items to display', async () => {
      renderOfferBody({})

      await screen.findByTestId('VenuePreviewImage')

      expect(
        screen.queryByTestId('topSeparator', { includeHiddenElements: true })
      ).not.toBeOnTheScreen()
    })

    describe('Venue button section', () => {
      it('should display venue button when this is not a cinema offer', async () => {
        const subcategory: Subcategory = {
          ...mockSubcategory,
          categoryId: CategoryIdEnum.LIVRE,
        }
        renderOfferBody({ subcategory })

        expect(
          await screen.findByTestId('Accéder à la page du lieu PATHE BEAUGRENELLE')
        ).toBeOnTheScreen()
      })

      it('should not display venue button when venue is not permanent', async () => {
        const offer: OfferResponse = {
          ...offerResponseSnap,
          venue: {
            ...offerResponseSnap.venue,
            isPermanent: false,
          },
        }
        renderOfferBody({ offer })

        await screen.findAllByText(offer.name)

        expect(
          screen.queryByTestId('Accéder à la page du lieu PATHE BEAUGRENELLE')
        ).not.toBeOnTheScreen()
      })

      it('should not display venue button when this is a cinema offer', async () => {
        const offer: OfferResponse = {
          ...offerResponseSnap,
          venue: {
            ...offerResponseSnap.venue,
            isPermanent: true,
          },
        }
        renderOfferBody({ offer })

        await screen.findAllByText(offer.name)

        expect(
          screen.queryByTestId('Accéder à la page du lieu PATHE BEAUGRENELLE')
        ).not.toBeOnTheScreen()
      })
    })

    describe('Summary info section', () => {
      it('should display duo info', async () => {
        const offer: OfferResponse = {
          ...offerResponseSnap,
          isDuo: true,
        }
        renderOfferBody({ offer })

        expect(await screen.findByText('Duo')).toBeOnTheScreen()
      })

      it('should not display duo info', async () => {
        const offer: OfferResponse = {
          ...offerResponseSnap,
          isDuo: false,
        }
        renderOfferBody({ offer })

        await screen.findAllByText(offer.name)

        expect(screen.queryByText('Duo')).not.toBeOnTheScreen()
      })
    })

    describe('Venue section', () => {
      it('should display venue section', async () => {
        renderOfferBody({})

        await screen.findAllByText(offerResponseSnap.name)

        expect(screen.getByText('Copier l’adresse')).toBeOnTheScreen()
      })

      it('should display venue distance tag when user share his position', async () => {
        renderOfferBody({ distance: '900+ km' })

        expect(await screen.findByText('à 900+ km')).toBeOnTheScreen()
      })

      it('should not display venue distance tag when user not share his position', async () => {
        mockPosition = null
        renderOfferBody({})

        await screen.findAllByText(offerResponseSnap.name)

        expect(screen.queryByText('à 900+ km')).not.toBeOnTheScreen()
      })
    })
  })

  describe('About section', () => {
    it('should display about section', async () => {
      const offer: OfferResponse = {
        ...offerResponseSnap,
        description: 'Cette offre est super cool cool cool cool cool cool',
        extraData: {
          speaker: 'Toto',
        },
        accessibility: {
          audioDisability: true,
          mentalDisability: true,
          motorDisability: false,
          visualDisability: false,
        },
      }
      renderOfferBody({ offer })

      await screen.findAllByText(offerResponseSnap.name)

      expect(screen.getByText('À propos')).toBeOnTheScreen()
    })

    it('should not display about section', async () => {
      const offer: OfferResponse = {
        ...offerResponseSnap,
        description: undefined,
        extraData: {},
        accessibility: {},
      }
      renderOfferBody({ offer })

      await screen.findAllByText(offerResponseSnap.name)

      expect(screen.queryByText('À propos')).not.toBeOnTheScreen()
    })
  })

  describe('Accessibility section', () => {
    it('should display accessibility when disabilities are defined', () => {
      const offer: OfferResponse = {
        ...offerResponseSnap,
        description: 'Cette offre est super cool cool cool cool cool cool',
        extraData: {
          speaker: 'Toto',
        },
        accessibility: {
          audioDisability: true,
          mentalDisability: true,
          motorDisability: false,
          visualDisability: true,
        },
      }
      renderOfferBody({ offer })

      expect(screen.getByText('Handicap visuel')).toBeOnTheScreen()
    })

    it('should not display accessibility when disabilities are not defined', () => {
      const offer: OfferResponse = {
        ...offerResponseSnap,
        accessibility: {},
      }

      renderOfferBody({ offer })

      expect(screen.queryByText('Accessibilité de l’offre')).not.toBeOnTheScreen()
    })
  })

  describe('ProposedBy section', () => {
    const offerWithDifferentAddress: OfferResponse = {
      ...offerResponseSnap,
      address: {
        label: 'Lieu différent',
        city: 'Paris',
        postalCode: '75001',
        coordinates: {
          latitude: 0.1,
          longitude: 0.1,
        },
        street: 'rue saint-denis',
        timezone: '',
      },
    }

    it('should display proposed section', async () => {
      renderOfferBody({ offer: offerWithDifferentAddress })

      await screen.findAllByText(offerResponseSnap.name)

      expect(screen.getByText('Proposé par')).toBeOnTheScreen()
    })

    it('should not display proposed section', async () => {
      renderOfferBody({})

      await screen.findAllByText(offerResponseSnap.name)

      expect(screen.queryByText('Proposé par')).not.toBeOnTheScreen()
    })

    it('should redirect to venue page when pressing proposed by section when venue is permanent', async () => {
      renderOfferBody({ offer: offerWithDifferentAddress })

      await screen.findByText('Proposé par')

      await user.press(screen.getByText(offerResponseSnap.venue.name))

      expect(mockNavigate).toHaveBeenCalledWith('Venue', { id: offerResponseSnap.venue.id })
    })

    it('should not redirect to venue page when pressing proposed by section when venue is not permanent', async () => {
      renderOfferBody({
        offer: {
          ...offerWithDifferentAddress,
          venue: { ...offerWithDifferentAddress.venue, isPermanent: false },
        },
      })

      await user.press(screen.getByText('Proposé par'))

      expect(mockNavigate).not.toHaveBeenCalled()
    })
  })

  it('should redirect to cookies management when pressing manage cookies button', async () => {
    renderOfferBody({})

    await user.press(await screen.findByText('Gérer mes cookies'))

    expect(mockNavigate).toHaveBeenCalledWith('ProfileStackNavigator', {
      screen: 'ConsentSettings',
      params: { offerId: offerResponseSnap.id },
    })
  })

  it('should display artist section', () => {
    const offer: OfferResponse = {
      ...offerResponseSnap,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      artists: [
        { id: '1', name: 'Stephen King' },
        { id: '2', name: 'Robert McCammon' },
      ],
    }

    renderOfferBody({
      offer,
      subcategory: mockSubcategoryBook,
    })

    expect(screen.getByText('Écrivains')).toBeOnTheScreen()
  })

  it('should not display artists with a hidden role', () => {
    const offer: OfferResponse = {
      ...offerResponseSnap,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      artists: [
        { id: '1', name: 'J. K. Rowling', role: ArtistType.author },
        { id: '2', name: 'Jean-François Ménard', role: ArtistType.translator },
        { id: '3', name: 'Préfacier Anonyme', role: ArtistType.preface_author },
      ],
    }

    renderOfferBody({
      offer,
      subcategory: mockSubcategoryBook,
    })

    expect(screen.getByText('J. K. Rowling')).toBeOnTheScreen()
    expect(screen.getByText('Jean-François Ménard')).toBeOnTheScreen()
    expect(screen.queryByText('Préfacier Anonyme')).not.toBeOnTheScreen()
  })

  it('should not display artist section when all artists have a hidden role', () => {
    const offer: OfferResponse = {
      ...offerResponseSnap,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      artists: [{ id: '1', name: 'Préfacier Anonyme', role: ArtistType.preface_author }],
    }

    renderOfferBody({
      offer,
      subcategory: mockSubcategoryBook,
    })

    expect(screen.queryByText('Écrivain')).not.toBeOnTheScreen()
  })

  it('should trigger ConsultArtist log when pressing artist playlist item and offer has several artists', async () => {
    const offer: OfferResponse = {
      ...offerResponseSnap,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      artists: [
        { id: '1', name: 'Stephen King' },
        { id: '2', name: 'Robert McCammon' },
      ],
    }

    renderOfferBody({
      offer,
      subcategory: mockSubcategoryBook,
    })

    await user.press(screen.getByLabelText('Stephen King - Artiste'))

    expect(analytics.logConsultArtist).toHaveBeenCalledWith({
      artistId: '1',
      artistName: 'Stephen King',
      from: 'offer',
      offerId: offer.id.toString(),
    })
  })

  it('should trigger ConsultArtist log when pressing artist playlist item and offer has single artist', async () => {
    const offer: OfferResponse = {
      ...offerResponseSnap,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      artists: [{ id: '1', name: 'Stephen King' }],
    }

    renderOfferBody({
      offer,
      subcategory: mockSubcategoryBook,
    })

    await user.press(screen.getByLabelText('Stephen King'))

    expect(analytics.logConsultArtist).toHaveBeenCalledWith({
      artistId: '1',
      artistName: 'Stephen King',
      from: 'offer',
      offerId: offer.id.toString(),
    })
  })

  it('should redirect to artist page when pressing artist playlist item', async () => {
    const offer: OfferResponse = {
      ...offerResponseSnap,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      artists: [
        { id: '1', name: 'Stephen King' },
        { id: '2', name: 'Robert McCammon' },
      ],
    }

    renderOfferBody({
      offer,
      subcategory: mockSubcategoryBook,
    })

    await user.press(screen.getByLabelText('Stephen King - Artiste'))

    expect(mockNavigate).toHaveBeenCalledWith('Artist', { id: '1' })
  })

  type RenderOfferBodyType = Partial<ComponentProps<typeof OfferBody>> & {
    isDesktopViewport?: boolean
  }

  function renderOfferBody({
    offer = offerResponseSnap,
    subcategory = mockSubcategory,
    isDesktopViewport,
    distance,
    hasVideoCookiesConsent,
    children,
  }: RenderOfferBodyType) {
    render(
      reactQueryProviderHOC(
        <OfferBody
          offer={offer}
          subcategory={subcategory}
          distance={distance}
          adviceVariantInfo={adviceVariantInfoFixture}
          hasVideoCookiesConsent={hasVideoCookiesConsent}
          onVideoConsentPress={jest.fn()}>
          {children}
        </OfferBody>
      ),
      {
        theme: { isDesktopViewport: isDesktopViewport ?? false },
      }
    )
  }
})
