import {
  PreviewBackendEnvironment,
  PreviewSwitchableConfig,
} from 'libs/environment/previewBackendOverride/types'

// Keep in sync with .env.testing / .env.preview and .env.staging.
// previewBackendConfig.native.test.ts checks this against the env files.
export const PREVIEW_BACKEND_CONFIG: Record<PreviewBackendEnvironment, PreviewSwitchableConfig> = {
  testing: {
    API_BASE_URL: 'https://backend.testing.passculture.team',
    ALGOLIA_ARTISTS_INDEX_NAME: 'testing-artists',
    ALGOLIA_OFFERS_INDEX_NAME: 'TESTING',
    ALGOLIA_OFFERS_INDEX_NAME_B: 'TESTING',
    ALGOLIA_SUGGESTIONS_INDEX_NAME: 'TESTING_query_suggestions',
    ALGOLIA_TOP_OFFERS_INDEX_NAME: 'TESTING',
    ALGOLIA_VENUES_INDEX_NAME: 'testing-venues',
    ALGOLIA_VENUES_INDEX_PLAYLIST_SEARCH: 'testing-venues',
    ALGOLIA_VENUES_INDEX_PLAYLIST_SEARCH_NEWEST: 'testing-venues',
    DMS_FOREIGN_CITIZEN_URL:
      'https://demarche.numerique.gouv.fr/commencer/test/147a4a88-e227-40b0-a181-cb1f956b6613',
    DMS_FRENCH_CITIZEN_URL:
      'https://demarche.numerique.gouv.fr/commencer/test/e1c52a6e-1d17-474f-98bf-dcef82f1f4fb',
    GCP_IMAGE_COULD_STORAGE_NAME: 'passculture-metier-ehp-testing-assets-fine-grained',
    ILLUSTRATIONS_BASE_URL: 'https://storage.googleapis.com/pass-culture-app-jeunes-assets-testing',
    SITE_PUBLIC_KEY: '6Le99T8aAAAAAHkcQXMC7AMD-FpieyEXFJqFdEC9',
    WEBAPP_V2_DOMAIN: 'app.testing.passculture.team',
  },
  staging: {
    API_BASE_URL: 'https://backend.staging.passculture.team',
    ALGOLIA_ARTISTS_INDEX_NAME: 'staging-artists',
    ALGOLIA_OFFERS_INDEX_NAME: 'STAGING',
    ALGOLIA_OFFERS_INDEX_NAME_B: 'PRODUCTION B',
    ALGOLIA_SUGGESTIONS_INDEX_NAME: 'STAGING_query_suggestions',
    ALGOLIA_TOP_OFFERS_INDEX_NAME: 'PRODUCTION Top offres',
    ALGOLIA_VENUES_INDEX_NAME: 'staging-venues',
    ALGOLIA_VENUES_INDEX_PLAYLIST_SEARCH: 'venues playlist search',
    ALGOLIA_VENUES_INDEX_PLAYLIST_SEARCH_NEWEST: 'venues playlist search newest',
    DMS_FOREIGN_CITIZEN_URL:
      'https://demarche.numerique.gouv.fr/commencer/test/fd9d173a-5aaf-4c84-8b91-93d8b149f2b2',
    DMS_FRENCH_CITIZEN_URL:
      'https://demarche.numerique.gouv.fr/commencer/test/19687d61-6b50-4549-b159-3744227969d1',
    GCP_IMAGE_COULD_STORAGE_NAME: 'passculture-metier-ehp-staging-assets-fine-grained',
    ILLUSTRATIONS_BASE_URL: 'https://storage.googleapis.com/pass-culture-app-jeunes-assets-staging',
    SITE_PUBLIC_KEY: '6LexBUcaAAAAAGgNSRU_yeUlzwOkrcq9LCzKzIZh',
    WEBAPP_V2_DOMAIN: 'app.staging.passculture.team',
  },
}
