import { env } from 'libs/environment/env'

export const isPreviewEnvironment = () => env.ENV === 'preview'
