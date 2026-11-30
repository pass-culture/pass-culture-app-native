export type ImageWithCredit = {
  url: string
  credit?: string | null
}

export type MovieScreeningOrigin = 'venue' | 'offer' | 'bookingDetails' | 'bookingConfirmation'
