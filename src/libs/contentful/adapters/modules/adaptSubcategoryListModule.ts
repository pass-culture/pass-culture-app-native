import { HomepageModuleType, SubcategoryListModule } from 'features/home/types'
import { SubcategoryListContentModel } from 'libs/contentful/types'

export const adaptSubcategoryListModule = (
  module: SubcategoryListContentModel
): SubcategoryListModule | null => {
  if (module.fields === undefined) return null

  return {
    id: module.sys.id,
    type: HomepageModuleType.SubcategoryListModule,
    title: module.fields.title,
  }
}
