import { SubcategoryIdEnum } from 'api/gen'
import { getDisplayableArtistPlaylists } from 'features/artist/helpers/getDisplayableArtistPlaylists'
import { mockedAlgoliaOffersWithSameArtistResponse } from 'libs/algolia/fixtures/algoliaFixtures'
import { AlgoliaOfferWithArtistAndEan } from 'libs/algolia/types'

describe('getDisplayableArtistPlaylists', () => {
  it('should expose displayable playlists in artist category mapping order', () => {
    const playlists = getDisplayableArtistPlaylists([
      buildArtistOffer({
        objectID: '1',
        name: 'Festival livre',
        subcategoryId: SubcategoryIdEnum.FESTIVAL_LIVRE,
      }),
      buildArtistOffer({
        objectID: '2',
        name: 'Livre papier',
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      }),
      buildArtistOffer({
        objectID: '3',
        name: 'Concert',
        subcategoryId: SubcategoryIdEnum.CONCERT,
      }),
      buildArtistOffer({
        objectID: '4',
        name: 'Festival cinéma',
        subcategoryId: SubcategoryIdEnum.FESTIVAL_CINE,
      }),
    ])

    expect(playlists.map(({ title }) => title)).toEqual([
      'Prochains concerts et festivals',
      'Livres',
      'Prochains festivals et salons du livre',
      'Prochains évènements de cinéma',
    ])
  })

  it('should ignore offers excluded from artist category mapping', () => {
    const playlists = getDisplayableArtistPlaylists([
      buildArtistOffer({
        objectID: '1',
        name: 'Jeu vidéo',
        subcategoryId: SubcategoryIdEnum.JEU_SUPPORT_PHYSIQUE,
      }),
    ])

    expect(playlists).toEqual([])
  })

  it('should expose distinct entry ids and playlist indexes', () => {
    const playlists = getDisplayableArtistPlaylists([
      buildArtistOffer({
        objectID: '1',
        name: 'Concert',
        subcategoryId: SubcategoryIdEnum.CONCERT,
      }),
      buildArtistOffer({
        objectID: '2',
        name: 'Livre papier',
        subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
      }),
      buildArtistOffer({
        objectID: '3',
        name: 'Festival livre',
        subcategoryId: SubcategoryIdEnum.FESTIVAL_LIVRE,
      }),
    ])

    expect(playlists.map(({ entryId, playlistIndex }) => ({ entryId, playlistIndex }))).toEqual([
      { entryId: 'artistOffersConcertsFestivals', playlistIndex: 0 },
      { entryId: 'artistOffersLivres', playlistIndex: 1 },
      { entryId: 'artistOffersFestivalsSalonsLivre', playlistIndex: 2 },
    ])
  })

  it('should offset playlist indexes from the base index', () => {
    const playlists = getDisplayableArtistPlaylists(
      [
        buildArtistOffer({
          objectID: '1',
          name: 'Concert',
          subcategoryId: SubcategoryIdEnum.CONCERT,
        }),
        buildArtistOffer({
          objectID: '2',
          name: 'Livre papier',
          subcategoryId: SubcategoryIdEnum.LIVRE_PAPIER,
        }),
      ],
      1
    )

    expect(playlists.map(({ playlistIndex }) => playlistIndex)).toEqual([1, 2])
  })

  it.each`
    enableNewThematicSearch | expectedTitles
    ${false}                | ${['Arts et loisirs créatifs', 'Musées et visites', 'Prochains évènements culturels']}
    ${true}                 | ${['Cours et loisirs créatifs', 'Visites et sorties', 'Prochains évènements culturels']}
  `(
    'should expose titles $expectedTitles when new thematic search is $enableNewThematicSearch',
    ({ enableNewThematicSearch, expectedTitles }) => {
      const playlists = getDisplayableArtistPlaylists(
        [
          buildArtistOffer({
            objectID: '1',
            name: 'Atelier',
            subcategoryId: SubcategoryIdEnum.ATELIER_PRATIQUE_ART,
          }),
          buildArtistOffer({
            objectID: '2',
            name: 'Visite',
            subcategoryId: SubcategoryIdEnum.VISITE,
          }),
          buildArtistOffer({
            objectID: '3',
            name: 'Festival art visuel',
            subcategoryId: SubcategoryIdEnum.FESTIVAL_ART_VISUEL,
          }),
        ],
        0,
        enableNewThematicSearch
      )

      expect(playlists.map(({ title }) => title)).toEqual(expectedTitles)
    }
  )
})

const buildArtistOffer = ({
  name,
  objectID,
  subcategoryId,
}: {
  name: string
  objectID: string
  subcategoryId: SubcategoryIdEnum
}): AlgoliaOfferWithArtistAndEan => ({
  ...mockedAlgoliaOffersWithSameArtistResponse[0],
  objectID,
  offer: {
    ...mockedAlgoliaOffersWithSameArtistResponse[0].offer,
    bookFormat: undefined,
    name,
    subcategoryId,
  },
})
