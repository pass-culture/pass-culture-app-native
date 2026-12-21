import { FlashList } from '@shopify/flash-list'
import { UseQueryResult } from '@tanstack/react-query'
import React, { FunctionComponent, useCallback, useState } from 'react'
import styled, { useTheme } from 'styled-components/native'

import {
  BookingListItemOfferResponse,
  BookingListItemResponse,
  BookingsListResponseV2,
  PostOneReactionRequest,
  PostReactionRequest,
  ReactionTypeEnum,
} from 'api/gen'
import { EndedBookingListItemWrapper } from 'features/bookings/components/EndedBookingListItemWrapper'
import { NoBookingsView } from 'features/bookings/components/NoBookingsView'
import { getEndedBookingDateLabel } from 'features/bookings/helpers/getEndedBookingDateLabel/getEndedBookingDateLabel'
import { ReactionChoiceModal } from 'features/reactions/components/ReactionChoiceModal/ReactionChoiceModal'
import { ReactionChoiceModalBodyEnum, ReactionFromEnum } from 'features/reactions/enum'
import { useReactionMutation } from 'features/reactions/queries/useReactionMutation'
import { LIKE_REVIEW_DELAY_MS } from 'libs/reviewInApp/types'
import { useReviewInApp } from 'libs/reviewInApp/useReviewInApp'
import { useModal } from 'ui/components/modals/useModal'
import { TAB_BAR_COMP_HEIGHT_V2 } from 'ui/theme/constants'

const keyExtractor: (item: BookingListItemResponse) => string = (item) => item.id.toString()

type Props = {
  useEndedBookingsQuery: () => UseQueryResult<BookingsListResponseV2, Error>
}

export const EndedBookings: FunctionComponent<Props> = ({ useEndedBookingsQuery }) => {
  const { designSystem } = useTheme()
  const { data: bookings = { bookings: [] } } = useEndedBookingsQuery()

  const { bookings: endedBookings } = bookings

  const { mutateAsync: addReaction } = useReactionMutation()
  const { requestReview } = useReviewInApp()

  const [selectedBookingOffer, setSelectedBookingOffer] = useState<BookingListItemOfferResponse>()
  const [selectedBookingOfferEndedDateLabel, setSelectedBookingOfferEndedDateLabel] =
    useState<string>('')
  const [userReaction, setUserReaction] = useState<ReactionTypeEnum | null>()

  const {
    visible: reactionModalVisible,
    showModal: showReactionModal,
    hideModal: hideReactionModal,
  } = useModal(false)

  const hasEndedBookings = endedBookings.length > 0

  const openReactionModal = useCallback(
    (booking: BookingListItemResponse) => {
      setSelectedBookingOffer(booking.stock.offer)
      setUserReaction(booking.userReaction)

      const endedBookingDateLabel =
        getEndedBookingDateLabel(booking.cancellationDate, booking.dateUsed) ?? ''
      setSelectedBookingOfferEndedDateLabel(endedBookingDateLabel)

      showReactionModal()
    },
    [showReactionModal]
  )

  const closeReactionModal = useCallback(() => {
    setSelectedBookingOffer(undefined)
    setUserReaction(undefined)
    hideReactionModal()
  }, [hideReactionModal])

  const onSaveReaction = useCallback(
    ({ offerId, reactionType }: PostOneReactionRequest) => {
      const reactionRequest: PostReactionRequest = {
        reactions: [{ offerId, reactionType }],
      }
      void addReaction(reactionRequest)
      return Promise.resolve(true)
    },
    [addReaction]
  )

  const handleSaveReaction = useCallback(
    async ({ offerId, reactionType }: PostOneReactionRequest) => {
      await onSaveReaction?.({ offerId, reactionType })
      if (reactionType === ReactionTypeEnum.LIKE) {
        void requestReview('booking_liked', { delayMs: LIKE_REVIEW_DELAY_MS })
      }
      hideReactionModal()
    },
    [hideReactionModal, onSaveReaction, requestReview]
  )

  const renderItem = useCallback(
    ({ item }) => {
      return (
        <EndedBookingListItemWrapper booking={item} handleShowReactionModal={openReactionModal} />
      )
    },
    [openReactionModal]
  )

  return (
    <React.Fragment>
      <FlashList
        contentContainerStyle={contentContainerStyle(designSystem)}
        data={endedBookings}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={hasEndedBookings ? <Placeholder /> : null}
        ListEmptyComponent={<NoBookingsView />}
        ListFooterComponent={hasEndedBookings ? <Placeholder /> : null}
      />

      {selectedBookingOffer ? (
        <ReactionChoiceModal
          offerId={selectedBookingOffer.id}
          offerName={selectedBookingOffer.name}
          imageUrl={selectedBookingOffer.imageUrl ?? ''}
          subcategoryId={selectedBookingOffer.subcategoryId}
          dateUsed={selectedBookingOfferEndedDateLabel}
          closeModal={closeReactionModal}
          visible={reactionModalVisible}
          defaultReaction={userReaction}
          onSave={handleSaveReaction}
          from={ReactionFromEnum.ENDED_BOOKING}
          bodyType={ReactionChoiceModalBodyEnum.VALIDATION}
        />
      ) : null}
    </React.Fragment>
  )
}

const contentContainerStyle = (designSystem) => ({
  flexGrow: 1,
  paddingBottom: TAB_BAR_COMP_HEIGHT_V2 + designSystem.size.spacing['2xl'],
})

const Placeholder = styled.View(({ theme }) => ({
  height: theme.designSystem.size.spacing.xl,
}))
