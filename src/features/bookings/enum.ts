export enum BookingsTab {
  CURRENT = 'En cours',
  COMPLETED = 'Terminées',
}

export type BookingsStatus = 'ongoing' | 'ended'

export const mapBookingsStatusToActiveTab = {
  [BookingsTab.CURRENT]: 'ongoing',
  [BookingsTab.COMPLETED]: 'ended',
} as const
