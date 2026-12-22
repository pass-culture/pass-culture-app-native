import React, { useEffect } from 'react'
import styled from 'styled-components/native'

import { OfferStockResponse } from 'api/gen'
import { useAuthContext } from 'features/auth/context/AuthContext'
import { BookDateChoice } from 'features/bookOffer/components/BookDateChoice'
import { BookHourChoice } from 'features/bookOffer/components/BookHourChoice'
import { BookPricesChoice } from 'features/bookOffer/components/BookPricesChoice'
import { DuoChoiceSelector } from 'features/bookOffer/components/DuoChoiceSelector'
import { STEP_LABEL, Step } from 'features/bookOffer/context/reducer'
import { useBookingContext } from 'features/bookOffer/context/useBookingContext'
import { getStockWithCategory } from 'features/bookOffer/helpers/bookingHelpers/bookingHelpers'
import { useCreditForOffer } from 'features/offer/helpers/useHasEnoughCredit/useHasEnoughCredit'
import { analytics } from 'libs/analytics/provider'

interface Props {
  stocks: OfferStockResponse[]
  offerIsDuo?: boolean
}

export const BookingEventChoices: React.FC<Props> = ({ stocks, offerIsDuo }) => {
  const { bookingState } = useBookingContext()
  const { user } = useAuthContext()
  const creditForOffer = useCreditForOffer(bookingState.offerId)
  const { step } = bookingState

  const stocksWithCategory = getStockWithCategory(stocks)

  const shouldDisplayDateSelection = step === Step.DATE
  const shouldDisplayHourSelection = step === Step.HOUR
  const shouldDisplayPriceSelection = step === Step.PRICE

  useEffect(
    function logDisplayedBookingModal() {
      void analytics.logDisplayModal({
        funnel: 'booking',
        modalName: STEP_LABEL[step],
        userId: user?.id,
        offerId: bookingState.offerId,
      })
    },
    [user?.id, bookingState.offerId, step]
  )

  return (
    <Container>
      {shouldDisplayDateSelection ? (
        <BookDateChoice stocks={stocks} userRemainingCredit={creditForOffer} />
      ) : null}
      {shouldDisplayHourSelection ? (
        <Wrapper>
          <BookHourChoice />
        </Wrapper>
      ) : null}
      {shouldDisplayPriceSelection ? (
        <Wrapper>
          <BookPricesChoice stocks={stocksWithCategory} isDuo={offerIsDuo} />
        </Wrapper>
      ) : null}
      {step >= Step.DUO ? (
        <Wrapper>
          <DuoChoiceSelector
            label="Nombre de places"
            labelVariant="title3"
            labelHeadingLevel="h2"
          />
        </Wrapper>
      ) : null}
    </Container>
  )
}

const Container = styled.View(({ theme }) => ({
  width: '100%',
  marginTop: -theme.designSystem.size.spacing.s,
}))
const Wrapper = styled.View(({ theme }) => ({ marginVertical: theme.designSystem.size.spacing.xl }))
