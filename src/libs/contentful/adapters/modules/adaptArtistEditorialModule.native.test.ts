import { formattedArtistEditorialModule } from 'features/home/fixtures/homepage.fixture'
import { adaptArtistEditorialModule } from 'libs/contentful/adapters/modules/adaptArtistEditorialModule'
import { additionalAlgoliaParametersWithOffersFixture } from 'libs/contentful/fixtures/algoliaModules.fixture'
import { artistEditorialModuleFixture } from 'libs/contentful/fixtures/artistEditorialModule.fixture'
import { ArtistEditorialFields } from 'libs/contentful/types'

describe('adaptArtistEditorialModule', () => {
  it('should adapt an artist editorial module', () => {
    expect(adaptArtistEditorialModule(artistEditorialModuleFixture)).toEqual(
      formattedArtistEditorialModule
    )
  })

  it('should adapt an artist editorial module with additional Algolia parameters', () => {
    const moduleWithAdditionalParameters = {
      ...artistEditorialModuleFixture,
      fields: {
        ...(artistEditorialModuleFixture.fields as ArtistEditorialFields),
        additionalAlgoliaParameters: additionalAlgoliaParametersWithOffersFixture,
      },
    }

    expect(
      adaptArtistEditorialModule(moduleWithAdditionalParameters)?.offersModuleParameters.map(
        ({ title, hitsPerPage }) => ({ title, hitsPerPage })
      )
    ).toEqual([
      { title: 'Son incroyable discographie', hitsPerPage: 3 },
      { title: 'Livre', hitsPerPage: 10 },
      { title: 'Ciné', hitsPerPage: 2 },
      { title: 'Musique', hitsPerPage: 2 },
    ])
  })
})
