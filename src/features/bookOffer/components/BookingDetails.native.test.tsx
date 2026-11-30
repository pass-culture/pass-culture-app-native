import React from 'react'

import { OfferResponse, OffersStocksResponse, ScreeningFeatures, SubcategoryIdEnum } from 'api/gen'
import { UserEligibilityType } from 'features/auth/helpers/getEligibilityType'
import { BookingState, Step, initialBookingState } from 'features/bookOffer/context/reducer'
import { mockDigitalOffer, mockOffer } from 'features/bookOffer/fixtures/offer'
import { useBookingStock } from 'features/bookOffer/helpers/useBookingStock'
import { IBookingContext } from 'features/bookOffer/types'
import { VenueListItem } from 'features/offer/components/VenueSelectionList/VenueSelectionList'
import { offerResponseSnap } from 'features/offer/fixtures/offerResponse'
import { offerStockResponseSnap } from 'features/offer/fixtures/offerStockResponse'
import * as UnderageUserAPI from 'features/profile/helpers/useIsUserUnderage'
import { beneficiaryUser } from 'fixtures/user'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { LocationMode } from 'libs/location/types'
import {
  defaultLocationState,
  locationActions,
  useLocationV2,
} from 'libs/locationV2/location.store'
import { SuggestedPlace } from 'libs/place/types'
import { QueryKeys } from 'libs/queryKeys'
import * as BookingOfferAPI from 'queries/offer/useBookingOfferQuery'
import { mockAuthContextWithUser } from 'tests/AuthContextUtils'
import { mockServer } from 'tests/mswServer'
import { queryCache, reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, render, screen, userEvent, waitFor } from 'tests/utils'
import * as useModalAPI from 'ui/components/modals/useModal'

import { BookingDetails, BookingDetailsProps } from './BookingDetails'

const mockDismissModal = jest.fn()
const mockDispatch = jest.fn()

const mockInitialBookingState = initialBookingState

const screeningStockId = 148409

let mockBookingStock = {
  price: 2000,
  id: screeningStockId,
  beginningDatetime: '2021-03-02T20:00:00',
} as ReturnType<typeof useBookingStock>

const emptyScreeningFeatures: ScreeningFeatures = {
  accessibility: { audio: [], mental: [], motor: [], visual: [] },
  audio: null,
  language: null,
  specialEventType: null,
  video: null,
}

const mockOfferId = 1337
const mockUseBookingContext: jest.Mock<IBookingContext> = jest.fn()
mockUseBookingContext.mockReturnValue({
  bookingState: { quantity: 1, offerId: mockOfferId } as BookingState,
  dismissModal: mockDismissModal,
  dispatch: mockDispatch,
})
jest.mock('features/bookOffer/context/useBookingContext', () => ({
  useBookingContext: () => mockUseBookingContext(),
}))

jest.mock('features/bookOffer/helpers/useBookingStock', () => ({
  useBookingStock: jest.fn(() => mockBookingStock),
}))

const mockUseBookingOffer = jest.spyOn(BookingOfferAPI, 'useBookingOfferQuery')
mockUseBookingOffer.mockReturnValue({ ...mockOffer, isDuo: false })

const mockStocks = mockOffer.stocks
const mockDigitalStocks = mockDigitalOffer.stocks

jest.mock('features/profile/helpers/useIsUserUnderage')
const mockedUseIsUserUnderage = jest.spyOn(UnderageUserAPI, 'useIsUserUnderage')

const mockUseSubcategoriesMapping = jest.fn()
jest.mock('libs/subcategories', () => ({
  useSubcategoriesMapping: jest.fn(() => mockUseSubcategoriesMapping()),
}))
mockUseSubcategoriesMapping.mockReturnValue({
  EVENEMENT_PATRIMOINE: { isEvent: true },
  LIVRE_PAPIER: { isEvent: false },
})

const mockOnPressBookOffer = jest.fn()

const offerVenues = [
  {
    title: 'Envie de lire',
    address: '94200 Ivry-sur-Seine, 16 rue Gabriel Peri',
    distance: '500 m',
    offerId: 1,
    price: 1000,
  },
  {
    title: 'Le Livre Éclaire',
    address: '75013 Paris, 56 rue de Tolbiac',
    distance: '1,5 km',
    offerId: 2,
    price: 1000,
  },
  {
    title: 'Hachette Livre',
    address: '94200 Ivry-sur-Seine, Rue Charles du Colomb',
    distance: '2,4 km',
    offerId: 3,
    price: 1000,
  },
]
const mockHasNextPage = true
const mockFetchNextPage = jest.fn()
const mockData = {
  pages: [
    {
      nbHits: 0,
      hits: [],
      page: 0,
    },
  ],
}
let mockVenueList: VenueListItem[] = []
let mockNbVenueItems = 0
jest.mock('queries/searchVenuesOffer/useSearchVenueOffersInfiniteQuery', () => ({
  useSearchVenueOffersInfiniteQuery: () => ({
    hasNextPage: mockHasNextPage,
    fetchNextPage: mockFetchNextPage,
    data: mockData,
    venueList: mockVenueList,
    nbVenueItems: mockNbVenueItems,
    isFetching: false,
  }),
}))

jest.mock('features/auth/context/AuthContext')

jest.mock('libs/firebase/analytics/analytics')

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

const user = userEvent.setup()
jest.useFakeTimers()

describe('<BookingDetails />', () => {
  beforeAll(() => {
    mockVenueList = []
    mockNbVenueItems = 0
  })

  beforeEach(() => {
    useLocationV2.setState(defaultLocationState)
    mockServer.getApi<OfferResponse>(`/v3/offer/${mockOfferId}`, offerResponseSnap)
    mockOffersStocks()
  })

  afterEach(() => {
    mockVenueList = []
    mockNbVenueItems = 0
    mockUseBookingOffer.mockReturnValue({ ...mockOffer, isDuo: false })
    mockUseSubcategoriesMapping.mockReturnValue({
      EVENEMENT_PATRIMOINE: { isEvent: true },
      LIVRE_PAPIER: { isEvent: false },
    })
    if (jest.isMockFunction(useModalAPI.useModal)) {
      jest.mocked(useModalAPI.useModal).mockRestore()
    }
  })

  describe('with initial state', () => {
    beforeEach(() => {
      mockUseBookingContext.mockReturnValueOnce({
        bookingState: mockInitialBookingState,
        dismissModal: mockDismissModal,
        dispatch: mockDispatch,
      })
      setFeatureFlags()
    })

    it('should initialize correctly state when offer isDigital', () => {
      mockBookingStock = undefined

      renderBookingDetails({ stocks: mockDigitalStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'SELECT_STOCK', payload: 148401 })
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'SELECT_QUANTITY', payload: 1 })
    })

    it('should initialize the state when offer isDigital only with first bookable stocks', () => {
      mockBookingStock = undefined
      const mockedStocks = [{ ...offerStockResponseSnap, isBookable: false, id: 123456 }]
      renderBookingDetails({ stocks: mockedStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(mockDispatch).not.toHaveBeenCalled()

      const mockOthersStocks = [
        { ...offerStockResponseSnap, isBookable: false, id: 123456 },
        { ...offerStockResponseSnap, isBookable: true, id: 1234567 },
        { ...offerStockResponseSnap, isBookable: true, id: 12345678 },
      ]
      renderBookingDetails({ stocks: mockOthersStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'SELECT_STOCK', payload: 1234567 })
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'SELECT_QUANTITY', payload: 1 })
      expect(mockDispatch).not.toHaveBeenCalledWith({ type: 'SELECT_STOCK', payload: 12345678 })
    })

    it('should not display the Duo selector when the offer is not duo', () => {
      renderBookingDetails({ stocks: mockDigitalStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(screen.queryByTestId('DuoChoiceSelector')).not.toBeOnTheScreen()
    })
  })

  describe('when user has selected options', () => {
    beforeEach(() => {
      mockUseBookingContext.mockReturnValueOnce({
        bookingState: { quantity: 1, offerId: mockOfferId } as BookingState,
        dismissModal: mockDismissModal,
        dispatch: mockDispatch,
      })
    })

    it('should render disable CTA when user is underage and stock is forbidden to underage', () => {
      mockBookingStock = {
        price: 2000,
        id: 148409,
        beginningDatetime: '2021-03-02T20:00:00',
        isForbiddenToUnderage: true,
      } as ReturnType<typeof useBookingStock>
      mockedUseIsUserUnderage.mockReturnValueOnce(true)
      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      const bookingButton = screen.getByText('Confirmer la réservation')

      expect(bookingButton).toBeDisabled()
    })

    it('should run validation booking when pressing "Confirmer la réservation" button', async () => {
      renderBookingDetails({
        stocks: mockStocks,
        onPressBookOffer: mockOnPressBookOffer,
      })

      const cguCheckbox = await screen.findByRole('checkbox', {
        name: 'J’ai lu et j’accepte les conditions générales d’utilisation - obligatoire',
        checked: false,
      })
      await user.press(cguCheckbox)

      const ConfirmButton = await screen.findByText('Confirmer la réservation')
      await user.press(ConfirmButton)

      expect(mockOnPressBookOffer).toHaveBeenCalledTimes(1)
    })

    it('should not display the loading screen when booking validation is not in progress', () => {
      renderBookingDetails({
        stocks: mockStocks,
        onPressBookOffer: mockOnPressBookOffer,
      })

      expect(screen.queryByTestId('loadingScreen')).not.toBeOnTheScreen()
    })

    it('should display the loading screen when booking validation is in progress', () => {
      renderBookingDetails({
        stocks: mockStocks,
        isLoading: true,
        onPressBookOffer: mockOnPressBookOffer,
      })

      expect(screen.getByTestId('loadingScreen')).toBeOnTheScreen()
    })
  })

  it('should change step to confirmation when step is date and offer is not an event', () => {
    mockUseBookingContext.mockReturnValueOnce({
      bookingState: mockInitialBookingState,
      dismissModal: mockDismissModal,
      dispatch: mockDispatch,
    })
    mockUseBookingOffer.mockReturnValueOnce(mockDigitalOffer)
    renderBookingDetails({ stocks: mockDigitalStocks, onPressBookOffer: mockOnPressBookOffer })

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'CHANGE_STEP', payload: Step.CONFIRMATION })
  })

  it('should not change step to confirmation when step is date and offer is an event', () => {
    mockUseBookingContext.mockReturnValueOnce({
      bookingState: mockInitialBookingState,
      dismissModal: mockDismissModal,
      dispatch: mockDispatch,
    })
    mockUseBookingOffer.mockReturnValueOnce(mockOffer)
    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

    expect(mockDispatch).not.toHaveBeenCalledWith({
      type: 'CHANGE_STEP',
      payload: Step.CONFIRMATION,
    })
  })

  describe('duo selector', () => {
    beforeEach(() => {
      const duoBookingState: BookingState = {
        ...mockInitialBookingState,
        quantity: 2,
      }
      mockUseBookingContext.mockReturnValueOnce({
        bookingState: duoBookingState,
        dismissModal: mockDismissModal,
        dispatch: mockDispatch,
      })
    })

    it('should not display the Duo selector when the offer is duo but is an event', () => {
      mockUseBookingOffer.mockReturnValueOnce({ ...mockOffer, isDuo: true })

      mockUseSubcategoriesMapping.mockReturnValueOnce({
        EVENEMENT_PATRIMOINE: { isEvent: true },
      })

      renderBookingDetails({ stocks: mockDigitalStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(screen.queryByTestId('DuoChoiceSelector')).not.toBeOnTheScreen()
    })

    it('should display the Duo selector when the offer is duo and not an event', async () => {
      mockUseBookingOffer.mockReturnValueOnce({ ...mockOffer, isDuo: true })

      mockUseSubcategoriesMapping.mockReturnValueOnce({
        EVENEMENT_PATRIMOINE: { isEvent: false },
      })

      renderBookingDetails({ stocks: mockDigitalStocks, onPressBookOffer: mockOnPressBookOffer })
      await screen.findByText('Informations')

      expect(await screen.findByTestId('DuoChoiceSelector')).toBeOnTheScreen()
    })
  })

  it('should not display venue address in information section', async () => {
    mockUseBookingOffer.mockReturnValueOnce({ ...mockOffer, isDuo: true })

    mockUseSubcategoriesMapping.mockReturnValueOnce({
      EVENEMENT_PATRIMOINE: { isEvent: false },
    })

    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
    await screen.findByText('Informations')

    expect(screen.queryByTestId('address')).not.toBeOnTheScreen()
  })

  it('should display venue section', async () => {
    mockUseBookingOffer.mockReturnValueOnce({
      ...mockOffer,
      isDuo: true,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
    })

    mockUseSubcategoriesMapping.mockReturnValueOnce({
      LIVRE_PAPIER: { isEvent: false },
    })

    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
    await screen.findByText('Informations')

    expect(await screen.findByText('Lieu de retrait')).toBeOnTheScreen()
  })

  describe('venue name', () => {
    it('should display venue name in venue section', async () => {
      mockUseBookingOffer.mockReturnValueOnce({
        ...mockOffer,
        isDuo: true,
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      })

      mockUseSubcategoriesMapping.mockReturnValueOnce({
        LIVRE_PAPIER: { isEvent: false },
      })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
      await screen.findByText('Informations')

      expect(await screen.findByTestId('venueName')).toBeOnTheScreen()
    })

    it('should display name from offer address when present', async () => {
      mockUseBookingOffer.mockReturnValueOnce({
        ...mockOffer,
        isDuo: true,
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      })

      mockUseSubcategoriesMapping.mockReturnValueOnce({
        LIVRE_PAPIER: { isEvent: false },
      })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(await screen.findByText('PATHE MONTPARNASSE')).toBeOnTheScreen()
    })

    it('should display venue name when offer address is not present', async () => {
      mockUseBookingOffer.mockReturnValueOnce({
        ...mockOffer,
        address: undefined,
        isDuo: true,
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      })

      mockUseSubcategoriesMapping.mockReturnValueOnce({
        LIVRE_PAPIER: { isEvent: false },
      })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(await screen.findByText('Cinéma de la fin')).toBeOnTheScreen()
    })
  })

  describe('venue address', () => {
    it('should display venue address in venue section', async () => {
      mockUseBookingOffer.mockReturnValueOnce({
        ...mockOffer,
        isDuo: true,
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      })

      mockUseSubcategoriesMapping.mockReturnValueOnce({
        LIVRE_PAPIER: { isEvent: false },
      })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
      await screen.findByText('Informations')

      expect(await screen.findByTestId('venueAddress')).toBeOnTheScreen()
    })

    it('should display offer address when present', async () => {
      mockUseBookingOffer.mockReturnValueOnce({
        ...mockOffer,
        isDuo: true,
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      })

      mockUseSubcategoriesMapping.mockReturnValueOnce({
        LIVRE_PAPIER: { isEvent: false },
      })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(await screen.findByText('2 RUE DU CAFÉ, 75013 PARIS 13')).toBeOnTheScreen()
    })

    it('should display venue address when offer.address is not present', async () => {
      mockUseBookingOffer.mockReturnValueOnce({
        ...mockOffer,
        address: undefined,
        isDuo: true,
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      })

      mockUseSubcategoriesMapping.mockReturnValueOnce({
        LIVRE_PAPIER: { isEvent: false },
      })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(await screen.findByText('RUE DE CALI, 97310 Kourou')).toBeOnTheScreen()
    })
  })

  it('should display "Modifier" button when offer subcategory is "Livre papier", EAN defined and that there are other venues offering the same offer', async () => {
    mockUseBookingOffer.mockReturnValueOnce({
      ...mockOffer,
      isDuo: true,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      extraData: { ean: '12345678' },
    })

    mockUseSubcategoriesMapping.mockReturnValueOnce({
      LIVRE_PAPIER: { isEvent: false },
    })
    mockNbVenueItems = 2
    mockVenueList = offerVenues

    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
    await screen.findByText('Informations')

    expect(await screen.findByText('Modifier')).toBeOnTheScreen()
  })

  it('should not display "Modifier" button when offer subcategory is "Livre papier", EAN defined and that there are not other venues offering the same offer', async () => {
    mockUseBookingOffer.mockReturnValueOnce({
      ...mockOffer,
      isDuo: true,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      extraData: { ean: '12345678' },
    })

    mockUseSubcategoriesMapping.mockReturnValueOnce({
      LIVRE_PAPIER: { isEvent: false },
    })
    mockNbVenueItems = 0
    mockVenueList = []

    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
    await screen.findByText('Informations')

    expect(screen.queryByText('Modifier')).not.toBeOnTheScreen()
  })

  it('should display "Modifier" button when offer subcategory is "Livre audio physique", EAN defined and that there are other venues offering the same offer', async () => {
    mockUseBookingOffer.mockReturnValueOnce({
      ...mockOffer,
      isDuo: true,
      subcategoryId: SubcategoryIdEnum.LIVRE_AUDIO_PHYSIQUE,
      extraData: { ean: '12345678' },
    })

    mockUseSubcategoriesMapping.mockReturnValueOnce({
      LIVRE_AUDIO_PHYSIQUE: { isEvent: false },
    })
    mockNbVenueItems = 2
    mockVenueList = offerVenues

    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
    await screen.findByText('Informations')

    expect(await screen.findByText('Modifier')).toBeOnTheScreen()
  })

  it('should not display "Modifier" button when offer subcategory is "Livre audio physique", EAN defined and that there are not other venues offering the same offer', async () => {
    mockUseBookingOffer.mockReturnValueOnce({
      ...mockOffer,
      isDuo: true,
      subcategoryId: SubcategoryIdEnum.LIVRE_AUDIO_PHYSIQUE,
      extraData: { ean: '12345678' },
    })

    mockUseSubcategoriesMapping.mockReturnValueOnce({
      LIVRE_AUDIO_PHYSIQUE: { isEvent: false },
    })
    mockNbVenueItems = 0
    mockVenueList = []

    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
    await screen.findByText('Informations')

    expect(screen.queryByText('Modifier')).not.toBeOnTheScreen()
  })

  it('should not display "Modifier" button when offer subcategory is "Livre papier" and EAN not defined', async () => {
    mockUseBookingOffer.mockReturnValueOnce({
      ...mockOffer,
      isDuo: true,
      subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
    })

    mockUseSubcategoriesMapping.mockReturnValueOnce({
      LIVRE_PAPIER: { isEvent: false },
    })

    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
    await screen.findByText('Informations')

    expect(screen.queryByText('Modifier')).not.toBeOnTheScreen()
  })

  it('should not display "Modifier" button when offer subcategory is "Livre audio physique" and EAN not defined', async () => {
    mockUseBookingOffer.mockReturnValueOnce({
      ...mockOffer,
      isDuo: true,
      subcategoryId: SubcategoryIdEnum.LIVRE_AUDIO_PHYSIQUE,
    })

    mockUseSubcategoriesMapping.mockReturnValueOnce({
      LIVRE_AUDIO_PHYSIQUE: { isEvent: false },
    })

    renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })
    await screen.findByText('Informations')

    expect(screen.queryByText('Modifier')).not.toBeOnTheScreen()
  })

  describe('venue selection modal', () => {
    const mockShowModal = jest.fn()
    const modalSettings = {
      visible: false,
      showModal: mockShowModal,
      hideModal: jest.fn(),
      toggleModal: jest.fn(),
    }

    beforeEach(() => {
      modalSettings.visible = false
      modalSettings.showModal = mockShowModal
      jest.spyOn(useModalAPI, 'useModal').mockReturnValue(modalSettings)
      mockUseBookingOffer.mockReturnValue({
        ...mockOffer,
        isDuo: true,
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
        extraData: { ean: '12345678' },
      })
      mockUseSubcategoriesMapping.mockReturnValue({
        LIVRE_PAPIER: { isEvent: false },
      })
      mockNbVenueItems = 2
      mockVenueList = offerVenues
      mockShowModal.mockClear()
    })

    it('should open venue selection modal when pressing "Modifier" button', async () => {
      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      await user.press(await screen.findByText('Modifier'))

      expect(mockShowModal).toHaveBeenCalledTimes(1)
    })

    it('should update the booking offer when the user choose an other venue', async () => {
      modalSettings.visible = true

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      await user.press(screen.getByText('Le Livre Éclaire'))

      await user.press(screen.getByText('Choisir ce lieu'))

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'CHANGE_OFFER', payload: 2 })
    })
  })

  describe('HeaderMessage', () => {
    it.each`
      locationMode                 | place                                                                                      | headerMessage
      ${LocationMode.AROUND_ME}    | ${null}                                                                                    | ${'Lieux disponibles autour de moi'}
      ${LocationMode.EVERYWHERE}   | ${null}                                                                                    | ${'Lieux à proximité de “PATHE MONTPARNASSE”'}
      ${LocationMode.AROUND_PLACE} | ${{ label: 'PARIS 13', info: 'France', geolocation: { longitude: 3.12, latitude: 46.2 } }} | ${'Lieux à proximité de “PARIS 13”'}
    `(
      'should return "$headerMessage" when location mode is $locationMode and place is $place',
      async ({
        locationMode,
        place,
        headerMessage,
      }: {
        locationMode: LocationMode
        place: SuggestedPlace | null
        headerMessage: string
      }) => {
        mockUseBookingOffer.mockReturnValue({
          ...mockOffer,
          subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
          extraData: {
            ean: '2765410054',
          },
        })
        mockNbVenueItems = 2
        mockVenueList = offerVenues
        useLocationV2.setState(defaultLocationState)
        locationActions.setLocationMode(locationMode)
        locationActions.setPlace(place)

        renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

        await user.press(screen.getByText('Modifier'))

        expect(screen.getByText(headerMessage)).toBeOnTheScreen()
      }
    )
  })

  describe('CGU', () => {
    it('should have "Confirmer la réservation" disabled when CGU button has not been checked', async () => {
      renderBookingDetails({
        stocks: mockStocks,
        onPressBookOffer: mockOnPressBookOffer,
      })

      await screen.findByRole('checkbox', {
        name: 'J’ai lu et j’accepte les conditions générales d’utilisation - obligatoire',
        checked: false,
      })

      const bookingButton = screen.getByText('Confirmer la réservation')

      expect(bookingButton).toBeDisabled()
    })
  })

  it('should have "Confirmer la réservation" enabled when CGU button has been checked', async () => {
    renderBookingDetails({
      stocks: mockStocks,
      onPressBookOffer: mockOnPressBookOffer,
    })

    const cguCheckbox = await screen.findByRole('checkbox', {
      name: 'J’ai lu et j’accepte les conditions générales d’utilisation - obligatoire',
      checked: false,
    })

    await user.press(cguCheckbox)

    const bookingButton = screen.getByText('Confirmer la réservation')

    expect(bookingButton).toBeEnabled()
  })

  it('should display deducted amount message', async () => {
    renderBookingDetails({
      stocks: mockStocks,
      onPressBookOffer: mockOnPressBookOffer,
    })

    const deductedAmountMessage = await screen.findByText(
      '20 € seront déduits de ton crédit pass Culture',
      { hidden: true }
    )

    expect(deductedAmountMessage).toBeOnTheScreen()
  })

  it('should not display deducted amount message when free user status', async () => {
    mockAuthContextWithUser({
      ...beneficiaryUser,
      eligibilityType: UserEligibilityType.ELIGIBLE_CREDIT_V3_15_16,
    })

    renderBookingDetails({
      stocks: mockStocks,
      onPressBookOffer: mockOnPressBookOffer,
    })

    const deductedAmountMessage = screen.queryByText(
      '20 € seront déduits de ton crédit pass Culture'
    )

    await screen.findByText('Confirmer la réservation')

    expect(deductedAmountMessage).not.toBeOnTheScreen()
  })

  describe('screening details', () => {
    const screeningBookingState = {
      quantity: 1,
      offerId: mockOfferId,
      stockId: screeningStockId,
    } as BookingState

    beforeEach(() => {
      setFeatureFlags([RemoteStoreFeatureFlags.ENABLE_SPECIAL_EVENT_SCREENINGS])
      mockUseBookingOffer.mockReturnValue({
        ...mockOffer,
        isDuo: false,
        subcategoryId: SubcategoryIdEnum.SEANCE_CINE,
      })
      mockUseSubcategoriesMapping.mockReturnValue({ SEANCE_CINE: { isEvent: true } })
      mockUseBookingContext.mockReturnValue({
        bookingState: screeningBookingState,
        dismissModal: mockDismissModal,
        dispatch: mockDispatch,
      })
    })

    afterEach(() => {
      mockUseBookingContext.mockReturnValue({
        bookingState: { quantity: 1, offerId: mockOfferId } as BookingState,
        dismissModal: mockDismissModal,
        dispatch: mockDispatch,
      })
    })

    it('should not fetch screening details when the special event screenings feature flag is disabled', async () => {
      setFeatureFlags()
      mockOffersStocks({ ...emptyScreeningFeatures, specialEventType: 'AVANT_PREMIERE' })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      await screen.findByText('Confirmer la réservation')

      const screeningQuery = queryCache
        .getAll()
        .find((cachedQuery) => cachedQuery.queryKey[0] === QueryKeys.OFFER_STOCKS_SPECIAL_EVENT)

      expect(screeningQuery?.state).toMatchObject({ status: 'pending', fetchStatus: 'idle' })
      expect(
        screen.queryByText('Voir le détail des informations de la séance')
      ).not.toBeOnTheScreen()
    })

    it('should display the screening details accordion when the stock has screening features', async () => {
      mockOffersStocks({ ...emptyScreeningFeatures, specialEventType: 'AVANT_PREMIERE' })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      expect(
        await screen.findByText('Voir le détail des informations de la séance')
      ).toBeOnTheScreen()

      await user.press(screen.getByText('Voir le détail des informations de la séance'))
      act(() => {
        jest.runAllTimers()
      })

      expect(
        screen.getByText('Le film est projeté avant sa sortie officielle en salles.')
      ).toBeOnTheScreen()
    })

    it('should log ConsultDetails when opening the screening details accordion', async () => {
      mockOffersStocks({ ...emptyScreeningFeatures, specialEventType: 'AVANT_PREMIERE' })

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      await user.press(await screen.findByText('Voir le détail des informations de la séance'))

      expect(analytics.logConsultDetails).toHaveBeenCalledWith({
        featureName: 'SpecialMovieScreening',
        origin: 'bookingDetails',
        offerId: mockOffer.id,
        stockId: screeningStockId,
      })
    })

    it('should not display the screening details accordion when the stock has none', async () => {
      mockOffersStocks(emptyScreeningFeatures)

      renderBookingDetails({ stocks: mockStocks, onPressBookOffer: mockOnPressBookOffer })

      await screen.findByText('Confirmer la réservation')

      await waitFor(() => {
        const screeningQuery = queryCache
          .getAll()
          .find((cachedQuery) => cachedQuery.queryKey[0] === QueryKeys.OFFER_STOCKS_SPECIAL_EVENT)

        expect(screeningQuery?.state.status).toBe('success')
      })

      expect(
        screen.queryByText('Voir le détail des informations de la séance')
      ).not.toBeOnTheScreen()
    })
  })
})

const mockOffersStocks = (screeningFeatures: ScreeningFeatures | null = emptyScreeningFeatures) => {
  mockServer.postApi<OffersStocksResponse>('/v3/offers/stocks', {
    offers: [
      {
        venue: { timezone: 'UTC' },
        stocks: [
          {
            id: screeningStockId,
            price: 2000,
            beginningDatetime: '2021-03-02T20:00:00Z',
            isBookable: true,
            isExpired: false,
            isForbiddenToUnderage: false,
            isSoldOut: false,
            screeningFeatures,
          },
        ],
      },
    ],
  } as OffersStocksResponse)
}

function renderBookingDetails({
  stocks,
  isLoading = false,
  onPressBookOffer,
}: BookingDetailsProps) {
  return render(
    reactQueryProviderHOC(
      <BookingDetails stocks={stocks} isLoading={isLoading} onPressBookOffer={onPressBookOffer} />
    )
  )
}
