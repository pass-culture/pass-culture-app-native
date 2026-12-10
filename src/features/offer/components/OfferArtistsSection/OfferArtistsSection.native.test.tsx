import React from 'react'

import { navigate } from '__mocks__/@react-navigation/native'
import { ArtistType, CategoryIdEnum, OfferArtist, SubcategoryIdEnum } from 'api/gen'
import { OfferArtistsSection } from 'features/offer/components/OfferArtistsSection/OfferArtistsSection'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils'

const mockArtist = { id: '1', name: 'Edith Piaf' }
const mockMultiArtists = [
  { id: '1', name: 'Sam Worthington', role: ArtistType.film_actor },
  { id: '2', name: 'Zoe Saldana', role: ArtistType.film_actor },
  { id: '3', name: 'Sigourney Weaver', role: ArtistType.film_actor },
]
const mockFilmDirector = { id: '4', name: 'James Cameron', role: ArtistType.film_director }

const user = userEvent.setup()

jest.useFakeTimers()

const renderOfferArtistsSection = (artists: OfferArtist[]) =>
  render(
    reactQueryProviderHOC(
      <OfferArtistsSection
        artists={artists}
        offerCategoryId={CategoryIdEnum.MUSIQUE_ENREGISTREE}
        offerSubcategoryId={SubcategoryIdEnum.SUPPORT_PHYSIQUE_MUSIQUE_VINYLE}
        onPlaylistItemPress={jest.fn()}
        offerId={1}
      />
    )
  )

describe('<OfferArtistsSection />', () => {
  beforeEach(() => {
    setFeatureFlags()
  })

  describe('When single artist', () => {
    it('should display correctly', () => {
      renderOfferArtistsSection([mockArtist])

      expect(screen.getByText('Edith Piaf')).toBeOnTheScreen()
    })

    it('should display default avatar when image not defined', () => {
      renderOfferArtistsSection([mockArtist])

      expect(screen.getByTestId('defaultArtistAvatar')).toBeOnTheScreen()
    })

    it('should display artist image when image defined', () => {
      renderOfferArtistsSection([{ ...mockArtist, image: 'url' }])

      expect(screen.getByTestId('ArtistImage')).toBeOnTheScreen()
    })

    it('should display role as subtitle when role defined', () => {
      renderOfferArtistsSection([{ ...mockArtist, role: ArtistType.author }])

      expect(screen.getByText('Auteur')).toBeOnTheScreen()
      expect(screen.getByTestId('subtitleWithTitle')).toBeOnTheScreen()
    })

    it('should redirect to artist page when pressing button', async () => {
      renderOfferArtistsSection([mockArtist])

      await user.press(screen.getByLabelText('Edith Piaf'))

      expect(navigate).toHaveBeenCalledWith('Artist', { id: '1' })
    })

    it('should include the visible role in the artist link accessibility label', () => {
      renderOfferArtistsSection([{ ...mockArtist, role: ArtistType.author }])

      expect(screen.getByLabelText('Edith Piaf - Auteur')).toBeOnTheScreen()
    })

    it('should not have redirection to artist page when artist has not id', () => {
      renderOfferArtistsSection([{ ...mockArtist, id: undefined }])

      expect(screen.queryByLabelText('Edith Piaf')).not.toBeOnTheScreen()
    })

    it('should display singular section title', () => {
      renderOfferArtistsSection([mockArtist])

      expect(screen.getAllByText('Artiste')[0]).toBeOnTheScreen()
    })

    it('should not display filter buttons', () => {
      renderOfferArtistsSection([mockArtist])

      expect(screen.queryByTestId('filterButtons')).not.toBeOnTheScreen()
    })
  })

  describe('When multi artists', () => {
    it('should display correctly', () => {
      renderOfferArtistsSection(mockMultiArtists)

      expect(screen.getByText('Sam Worthington')).toBeOnTheScreen()
      expect(screen.getByText('Zoe Saldana')).toBeOnTheScreen()
      expect(screen.getByText('Sigourney Weaver')).toBeOnTheScreen()
    })

    it('should include the visible role in artist links accessibility labels', () => {
      renderOfferArtistsSection(mockMultiArtists)

      expect(screen.getByLabelText('Sam Worthington - Acteur')).toBeOnTheScreen()
    })

    it('should display plural section title', () => {
      renderOfferArtistsSection(mockMultiArtists)

      expect(screen.getByText('Artistes')).toBeOnTheScreen()
    })

    it('should not display filter buttons when there are only artists with the same role', () => {
      renderOfferArtistsSection(mockMultiArtists)

      expect(screen.queryByTestId('filterButtons')).not.toBeOnTheScreen()
    })

    it('should display filter buttons when there are artists with different roles', () => {
      renderOfferArtistsSection([...mockMultiArtists, mockFilmDirector])

      expect(screen.getByLabelText('Acteurs : Filtre non sélectionné')).toBeOnTheScreen()
      expect(screen.getByLabelText('Réalisateur : Filtre non sélectionné')).toBeOnTheScreen()
    })

    it('should display all artists by default', () => {
      renderOfferArtistsSection([...mockMultiArtists, mockFilmDirector])

      expect(screen.getByText('Sam Worthington')).toBeOnTheScreen()
      expect(screen.getByText('Zoe Saldana')).toBeOnTheScreen()
      expect(screen.getByText('Sigourney Weaver')).toBeOnTheScreen()
      expect(screen.getByText('James Cameron')).toBeOnTheScreen()
    })

    it('should filter artists when pressing filter button', async () => {
      renderOfferArtistsSection([...mockMultiArtists, mockFilmDirector])

      await user.press(screen.getByLabelText('Réalisateur : Filtre non sélectionné'))

      expect(screen.getByText('James Cameron')).toBeOnTheScreen()
      expect(screen.queryByText('Sam Worthington')).not.toBeOnTheScreen()
      expect(screen.queryByText('Zoe Saldana')).not.toBeOnTheScreen()
      expect(screen.queryByText('Sigourney Weaver')).not.toBeOnTheScreen()
    })

    it('should display all artists when pressing filter button then deselected', async () => {
      renderOfferArtistsSection([...mockMultiArtists, mockFilmDirector])

      await user.press(screen.getByLabelText('Réalisateur : Filtre non sélectionné'))

      expect(screen.getByText('James Cameron')).toBeOnTheScreen()
      expect(screen.queryByText('Sam Worthington')).not.toBeOnTheScreen()
      expect(screen.queryByText('Zoe Saldana')).not.toBeOnTheScreen()
      expect(screen.queryByText('Sigourney Weaver')).not.toBeOnTheScreen()

      await user.press(screen.getByLabelText('Réalisateur : Filtre sélectionné'))

      expect(screen.getByText('Sam Worthington')).toBeOnTheScreen()
      expect(screen.getByText('Zoe Saldana')).toBeOnTheScreen()
      expect(screen.getByText('Sigourney Weaver')).toBeOnTheScreen()
      expect(screen.getByText('James Cameron')).toBeOnTheScreen()
    })

    it('should display see all button when there are several artists', () => {
      renderOfferArtistsSection(mockMultiArtists)

      expect(screen.getByText('Voir tout')).toBeOnTheScreen()
    })

    it('should not display see all button when there is only one artist', () => {
      renderOfferArtistsSection([mockArtist])

      expect(screen.queryByText('Voir tout')).not.toBeOnTheScreen()
    })

    it('should trigger ClickSeeAll log when pressing see all button', async () => {
      renderOfferArtistsSection(mockMultiArtists)

      await user.press(screen.getByText('Voir tout'))

      expect(analytics.logClickSeeAll).toHaveBeenCalledWith({
        from: 'offer',
        moduleName: 'Artistes',
        type: 'artists',
      })
    })

    it('should redirect to VerticalPlaylistArtists when pressing see all button', async () => {
      renderOfferArtistsSection(mockMultiArtists)

      await user.press(screen.getByText('Voir tout'))

      expect(navigate).toHaveBeenCalledWith('VerticalPlaylistArtists', {
        offerId: 1,
        title: 'Artistes',
        originDetails: 'offer',
      })
    })
  })

  describe('When book artists with new roles', () => {
    const mockAuthor = { id: '1', name: 'J. K. Rowling', role: ArtistType.author }
    const mockIllustrator = { id: '2', name: 'Jean-Claude Götting', role: ArtistType.illustrator }
    const mockTranslator = { id: '3', name: 'Jean-François Ménard', role: ArtistType.translator }

    it('should display each artist role label', () => {
      renderOfferArtistsSection([mockAuthor, mockIllustrator, mockTranslator])

      expect(screen.getByLabelText('J. K. Rowling - Auteur')).toBeOnTheScreen()
      expect(screen.getByLabelText('Jean-Claude Götting - Illustrateur')).toBeOnTheScreen()
      expect(screen.getByLabelText('Jean-François Ménard - Traducteur')).toBeOnTheScreen()
    })

    it('should display a filter button per role', () => {
      renderOfferArtistsSection([mockAuthor, mockIllustrator, mockTranslator])

      expect(
        screen.getByRole('button', { name: 'Auteur : Filtre non sélectionné' })
      ).toBeOnTheScreen()
      expect(
        screen.getByRole('button', { name: 'Illustrateur : Filtre non sélectionné' })
      ).toBeOnTheScreen()
      expect(
        screen.getByRole('button', { name: 'Traducteur : Filtre non sélectionné' })
      ).toBeOnTheScreen()
    })

    it('should announce the selected state of a filter button', async () => {
      renderOfferArtistsSection([mockAuthor, mockIllustrator, mockTranslator])

      await user.press(screen.getByRole('button', { name: 'Traducteur : Filtre non sélectionné' }))

      expect(
        screen.getByRole('button', { name: 'Traducteur : Filtre sélectionné' })
      ).toBeOnTheScreen()
    })

    it('should display plural filter label when several artists have the same role', () => {
      renderOfferArtistsSection([
        mockAuthor,
        mockTranslator,
        { id: '4', name: 'Other Translator', role: ArtistType.translator },
      ])

      expect(screen.getByLabelText('Traducteurs : Filtre non sélectionné')).toBeOnTheScreen()
    })

    it('should display default role label when role undefined', () => {
      renderOfferArtistsSection([mockAuthor, { id: '4', name: 'Unknown Role' }])

      expect(screen.getByLabelText('Unknown Role - Artiste')).toBeOnTheScreen()
    })
  })
})
