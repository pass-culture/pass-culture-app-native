import { Environment } from 'libs/environment/schema'

export const PREVIEW_BACKEND_ENVIRONMENTS = ['testing', 'staging'] as const

export type PreviewBackendEnvironment = (typeof PREVIEW_BACKEND_ENVIRONMENTS)[number]

export const PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY = 'preview_backend_environment'

export const PREVIEW_SWITCHABLE_CONFIG_KEYS = [
  'API_BASE_URL',
  'ALGOLIA_ARTISTS_INDEX_NAME',
  'ALGOLIA_OFFERS_INDEX_NAME',
  'ALGOLIA_OFFERS_INDEX_NAME_B',
  'ALGOLIA_SUGGESTIONS_INDEX_NAME',
  'ALGOLIA_TOP_OFFERS_INDEX_NAME',
  'ALGOLIA_VENUES_INDEX_NAME',
  'ALGOLIA_VENUES_INDEX_PLAYLIST_SEARCH',
  'ALGOLIA_VENUES_INDEX_PLAYLIST_SEARCH_NEWEST',
  'DMS_FOREIGN_CITIZEN_URL',
  'DMS_FRENCH_CITIZEN_URL',
  'GCP_IMAGE_COULD_STORAGE_NAME',
  'ILLUSTRATIONS_BASE_URL',
  'SITE_PUBLIC_KEY',
  'WEBAPP_V2_DOMAIN',
] as const satisfies readonly (keyof Environment)[]

export type PreviewSwitchableConfig = Pick<
  Environment,
  (typeof PREVIEW_SWITCHABLE_CONFIG_KEYS)[number]
>
