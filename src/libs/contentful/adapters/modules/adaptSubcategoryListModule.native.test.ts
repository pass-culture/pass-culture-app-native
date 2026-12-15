import { formattedSubcategoryListModule } from 'features/home/fixtures/homepage.fixture'
import { adaptSubcategoryListModule } from 'libs/contentful/adapters/modules/adaptSubcategoryListModule'
import { subcategoryListFixture } from 'libs/contentful/fixtures/subcategoryList.fixture'

describe('adaptSubcategoryListModule', () => {
  it('should adapt a SubcategoryList module', () => {
    expect(adaptSubcategoryListModule(subcategoryListFixture)).toEqual(
      formattedSubcategoryListModule
    )
  })

  it('should return null when the module has no fields', () => {
    expect(adaptSubcategoryListModule({ ...subcategoryListFixture, fields: undefined })).toBeNull()
  })
})
