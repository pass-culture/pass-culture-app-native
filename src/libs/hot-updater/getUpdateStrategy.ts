import { env } from 'libs/environment/env'

export const getUpdateStrategy = () => (env.ENV === 'preview' ? 'fingerprint' : 'appVersion')
