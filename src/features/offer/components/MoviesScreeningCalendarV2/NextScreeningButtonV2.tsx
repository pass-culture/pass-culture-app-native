import React, { FC } from 'react'
import styled, { useTheme } from 'styled-components/native'

import { extractDateV2 } from 'features/offer/components/MovieCalendar/hooks/useMovieCalendarDayV2'
import { accessibilityRoleInternalNavigation } from 'shared/accessibility/helpers/accessibilityRoleInternalNavigation'
import { noUnderlineOnHover } from 'ui/components/buttons/noUnderlineOnHover'
import { styledButton } from 'ui/components/buttons/styledButton'
import { Touchable } from 'ui/components/touchable/Touchable'
import { PlainArrowNext } from 'ui/svg/icons/PlainArrowNext'
import { Typo } from 'ui/theme'

type Props = { onPress: () => void; date: string }

const NEXT_SCREENING_WORDING = 'Prochaine séance\u00a0:'

export const NextScreeningButtonV2: FC<Props> = ({ onPress, date }) => {
  const { dayDate, fullWeekDay, fullMonth } = extractDateV2(date)
  const { designSystem, icons } = useTheme()
  const NEXT_SCREENING_DATE = `${fullWeekDay} ${dayDate} ${fullMonth.toLocaleLowerCase()}`
  const accessibilityLabel = `${NEXT_SCREENING_WORDING} ${NEXT_SCREENING_DATE}`

  return (
    <StyledTouchable
      onPress={onPress}
      accessibilityRole={accessibilityRoleInternalNavigation()}
      accessibilityLabel={accessibilityLabel}>
      <Container>
        <Typo.BodyXs>{NEXT_SCREENING_WORDING}</Typo.BodyXs>
        <DateContainer>
          <PlainArrowNext
            color={designSystem.color.icon.brandSecondary}
            size={icons.sizes.extraSmall}
          />
          <StyledBodyAccentXs>{NEXT_SCREENING_DATE}</StyledBodyAccentXs>
        </DateContainer>
      </Container>
    </StyledTouchable>
  )
}

const StyledTouchable = styledButton(Touchable)({
  ...noUnderlineOnHover,
})

const Container = styled.View(({ theme }) => ({
  width: '100%',
  alignItems: 'center',
  backgroundColor: theme.designSystem.color.background.subtle,
  borderRadius: theme.designSystem.size.borderRadius.m,
  padding: theme.designSystem.size.spacing.l,
}))

const DateContainer = styled.View(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.designSystem.size.spacing.s,
}))

const StyledBodyAccentXs = styled(Typo.BodyAccentXs)(({ theme }) => ({
  color: theme.designSystem.color.text.brandSecondary,
}))
