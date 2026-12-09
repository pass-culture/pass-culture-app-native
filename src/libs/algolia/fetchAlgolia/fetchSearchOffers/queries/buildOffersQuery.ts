import {
  BuildOffersQueryArgs,
  buildOffersQueryBase,
} from 'libs/algolia/fetchAlgolia/fetchSearchOffers/helpers/buildOffersQueryBase'

export const buildOffersQuery = (args: BuildOffersQueryArgs) => buildOffersQueryBase(args)
