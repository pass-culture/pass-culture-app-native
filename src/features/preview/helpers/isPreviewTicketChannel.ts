const PREVIEW_TICKET_CHANNEL = /^PC-\d+$/

export const isPreviewTicketChannel = (channel: string | null): channel is string =>
  Boolean(channel && PREVIEW_TICKET_CHANNEL.test(channel))
