import React, { PropsWithChildren, useEffect } from 'react'

import {
  favoritesTabViewsActions,
  useIsReady,
  useUnviewedFavorites,
} from 'features/favorites/store/favoritesTabViewsStore'

export const FavoritesTabViewsProvider = ({ children }: PropsWithChildren) => {
  useEffect(function initializeFavoritesTabViews() {
    void favoritesTabViewsActions.initialize()
  }, [])

  return React.createElement(React.Fragment, null, children)
}

export const useFavoritesTabViews = () => ({
  isReady: useIsReady(),
  unviewedFavorites: useUnviewedFavorites(),
  markFavoritesViewed: favoritesTabViewsActions.markFavoritesViewed,
  markFavoriteUnviewed: favoritesTabViewsActions.markFavoriteUnviewed,
  removeUnviewedFavorite: favoritesTabViewsActions.removeUnviewedFavorite,
})
