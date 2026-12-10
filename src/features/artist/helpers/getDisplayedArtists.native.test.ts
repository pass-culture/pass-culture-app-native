import { ArtistType } from 'api/gen'
import { getDisplayedArtists } from 'features/artist/helpers/getDisplayedArtists'

describe('getDisplayedArtists', () => {
  it('should remove artists with a hidden role and keep the others', () => {
    const author = { id: '1', name: 'Author', role: ArtistType.author }
    const translator = { id: '2', name: 'Translator', role: ArtistType.translator }
    const withoutRole = { id: '3', name: 'Without role' }
    const prefaceAuthor = { id: '4', name: 'Preface author', role: ArtistType.preface_author }

    expect(getDisplayedArtists([author, prefaceAuthor, translator, withoutRole])).toEqual([
      author,
      translator,
      withoutRole,
    ])
  })
})
