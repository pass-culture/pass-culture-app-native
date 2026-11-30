import { FavoriteType } from 'features/favorites/enum'
import { StorageKey, storage } from 'libs/storage'
import { createStore } from 'libs/store/createStore'

type UnviewedFavorites = Record<FavoriteType, number[]>

type FavoriteUpdate =
  | { type: 'viewed' }
  | { type: 'added'; favoriteId: number }
  | { type: 'removed'; favoriteId: number }

type State = {
  isReady: boolean
  unviewedFavorites: UnviewedFavorites
  pendingUpdates: Partial<Record<FavoriteType, FavoriteUpdate[]>>
}

const STORAGE_KEYS: Record<FavoriteType, StorageKey> = {
  [FavoriteType.OFFER]: 'unviewed_favorite_offer_ids',
  [FavoriteType.VENUE]: 'unviewed_favorite_venue_ids',
  [FavoriteType.ARTIST]: 'unviewed_favorite_artist_ids',
}

const FAVORITE_TYPES = [FavoriteType.OFFER, FavoriteType.VENUE, FavoriteType.ARTIST]

const emptyUnviewedFavorites: UnviewedFavorites = {
  [FavoriteType.OFFER]: [],
  [FavoriteType.VENUE]: [],
  [FavoriteType.ARTIST]: [],
}

const defaultState: State = {
  isReady: false,
  unviewedFavorites: emptyUnviewedFavorites,
  pendingUpdates: {},
}

const readStoredFavoriteIds = async (type: FavoriteType): Promise<number[]> => {
  const favoriteIds = await storage.readObject<number[]>(STORAGE_KEYS[type])
  return Array.isArray(favoriteIds)
    ? favoriteIds.filter(
        (favoriteId) => typeof favoriteId === 'number' && Number.isFinite(favoriteId)
      )
    : []
}

const readUnviewedFavorites = async (): Promise<UnviewedFavorites> => {
  const [offers, venues, artists] = await Promise.all([
    readStoredFavoriteIds(FavoriteType.OFFER),
    readStoredFavoriteIds(FavoriteType.VENUE),
    readStoredFavoriteIds(FavoriteType.ARTIST),
  ])

  return {
    [FavoriteType.OFFER]: offers,
    [FavoriteType.VENUE]: venues,
    [FavoriteType.ARTIST]: artists,
  }
}

const applyFavoriteUpdate = (favoriteIds: number[], update: FavoriteUpdate): number[] => {
  switch (update.type) {
    case 'viewed':
      return favoriteIds.length ? [] : favoriteIds
    case 'added':
      return favoriteIds.includes(update.favoriteId)
        ? favoriteIds
        : [...favoriteIds, update.favoriteId]
    case 'removed':
      return favoriteIds.includes(update.favoriteId)
        ? favoriteIds.filter((favoriteId) => favoriteId !== update.favoriteId)
        : favoriteIds
  }
}

const applyFavoriteUpdates = (favoriteIds: number[], updates: FavoriteUpdate[]): number[] =>
  updates.reduce(
    (currentFavoriteIds, update) => applyFavoriteUpdate(currentFavoriteIds, update),
    favoriteIds
  )

const favoritesTabViewsStore = createStore({
  name: 'favorites-tab-views',
  defaultState,
  actions: (set, get) => {
    let initializationPromise: Promise<void> | undefined

    const updateUnviewedFavorites = (type: FavoriteType, update: FavoriteUpdate) => {
      const state = get()
      if (!state.isReady) {
        set({
          pendingUpdates: {
            ...state.pendingUpdates,
            [type]: [...(state.pendingUpdates[type] ?? []), update],
          },
        })
        return
      }

      const currentFavoriteIds = state.unviewedFavorites[type]
      const nextFavoriteIds = applyFavoriteUpdate(currentFavoriteIds, update)
      if (nextFavoriteIds === currentFavoriteIds) return

      const unviewedFavorites = { ...state.unviewedFavorites, [type]: nextFavoriteIds }
      set({ unviewedFavorites })
      void storage.saveObject(STORAGE_KEYS[type], nextFavoriteIds)
    }

    return {
      initialize: () => {
        if (get().isReady) return Promise.resolve()
        if (initializationPromise) return initializationPromise

        initializationPromise = readUnviewedFavorites()
          .then((storedUnviewedFavorites) => {
            const pendingUpdates = get().pendingUpdates
            const initialUnviewedFavorites = {
              [FavoriteType.OFFER]: applyFavoriteUpdates(
                storedUnviewedFavorites[FavoriteType.OFFER],
                pendingUpdates[FavoriteType.OFFER] ?? []
              ),
              [FavoriteType.VENUE]: applyFavoriteUpdates(
                storedUnviewedFavorites[FavoriteType.VENUE],
                pendingUpdates[FavoriteType.VENUE] ?? []
              ),
              [FavoriteType.ARTIST]: applyFavoriteUpdates(
                storedUnviewedFavorites[FavoriteType.ARTIST],
                pendingUpdates[FavoriteType.ARTIST] ?? []
              ),
            }

            set({
              isReady: true,
              unviewedFavorites: initialUnviewedFavorites,
              pendingUpdates: {},
            })

            FAVORITE_TYPES.forEach((type) => {
              if (pendingUpdates[type]?.length) {
                void storage.saveObject(STORAGE_KEYS[type], initialUnviewedFavorites[type])
              }
            })
          })
          .finally(() => {
            initializationPromise = undefined
          })

        return initializationPromise
      },
      markFavoritesViewed: (type: FavoriteType) =>
        updateUnviewedFavorites(type, { type: 'viewed' }),
      markFavoriteUnviewed: (type: FavoriteType, favoriteId: number) =>
        updateUnviewedFavorites(type, { type: 'added', favoriteId }),
      removeUnviewedFavorite: (type: FavoriteType, favoriteId: number) =>
        updateUnviewedFavorites(type, { type: 'removed', favoriteId }),
      reset: () => set(defaultState),
    }
  },
  selectors: {
    selectIsReady: () => (state) => state.isReady,
    selectUnviewedFavorites: () => (state) => state.unviewedFavorites,
  },
})

export const favoritesTabViewsActions = favoritesTabViewsStore.actions
const { useIsReady, useUnviewedFavorites } = favoritesTabViewsStore.hooks

export const useFavoritesTabViews = () => ({
  isReady: useIsReady(),
  unviewedFavorites: useUnviewedFavorites(),
  markFavoritesViewed: favoritesTabViewsActions.markFavoritesViewed,
  markFavoriteUnviewed: favoritesTabViewsActions.markFavoriteUnviewed,
  removeUnviewedFavorite: favoritesTabViewsActions.removeUnviewedFavorite,
})
