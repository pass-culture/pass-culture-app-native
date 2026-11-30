import React, { memo, useContext, useEffect, useMemo, useReducer } from 'react'

import {
  initialFavoritesState,
  favoritesReducer,
  FavoritesContext as FavoritesContextType,
} from 'features/favorites/context/reducer'
import { favoritesTabViewsActions } from 'features/favorites/store/favoritesTabViewsStore'

const FavoritesContext = React.createContext<FavoritesContextType | null>(null)

export const FavoritesWrapper = memo<{ children: React.JSX.Element }>(function FavoritesWrapper({
  children,
}: {
  children: React.JSX.Element
}) {
  useEffect(function initializeFavoritesTabViews() {
    void favoritesTabViewsActions.initialize()
  }, [])

  const [contextValueWithoutDispatch, dispatch] = useReducer(
    favoritesReducer,
    initialFavoritesState
  )
  const contextValue = useMemo(
    () => ({ ...contextValueWithoutDispatch, dispatch }),
    [contextValueWithoutDispatch, dispatch]
  )
  return <FavoritesContext.Provider value={contextValue}>{children}</FavoritesContext.Provider>
})

export const useFavoritesState = (): FavoritesContextType => {
  return useContext(FavoritesContext) as FavoritesContextType
}
