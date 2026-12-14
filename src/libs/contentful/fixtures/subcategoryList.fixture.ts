import { ContentTypes, SubcategoryListContentModel } from 'libs/contentful/types'

export const subcategoryListFixture: SubcategoryListContentModel = {
  sys: {
    space: {
      sys: {
        type: 'Link',
        linkType: 'Space',
        id: '2bg01iqy0isv',
      },
    },
    id: '5sAvU6ZlrW1mGZyjBxOQ8k',
    type: 'Entry',
    createdAt: '2026-12-14T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
    environment: {
      sys: {
        id: 'testing',
        type: 'Link',
        linkType: 'Environment',
      },
    },
    revision: 1,
    contentType: {
      sys: {
        type: 'Link',
        linkType: 'ContentType',
        id: ContentTypes.SUBCATEGORY_LIST,
      },
    },
    locale: 'en-US',
  },
  fields: {
    title: 'Tout parcourir',
  },
}
