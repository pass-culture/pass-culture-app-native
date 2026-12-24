import React, { FunctionComponent } from 'react'
import { Platform, StyleProp, View, ViewStyle } from 'react-native'
import styled from 'styled-components/native'

import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { useHandleFocus } from 'libs/hooks/useHandleFocus'
import { getComputedAccessibilityLabel } from 'shared/accessibility/helpers/getComputedAccessibilityLabel'
import { ColorsType } from 'theme/types'
import { styledButton } from 'ui/components/buttons/styledButton'
import { GenericBanner } from 'ui/components/ModuleBanner/GenericBanner'
import { StepButtonState, StepDetails } from 'ui/components/StepButton/types'
import { Touchable } from 'ui/components/touchable/Touchable'
import { InternalTouchableLink } from 'ui/components/touchableLink/InternalTouchableLink'
import { InternalNavigationProps } from 'ui/components/touchableLink/types'
import { AccessibleIcon } from 'ui/svg/icons/types'
import { getSpacing, Typo } from 'ui/theme'
import { customFocusOutline } from 'ui/theme/customFocusOutline/customFocusOutline'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

interface Props {
  step: StepDetails
  navigateTo?: InternalNavigationProps['navigateTo']
  onPress?: () => void
}

const isWeb = Platform.OS === 'web'

export const StepButton = ({ step, navigateTo, onPress }: Props) => {
  const focusProps = useHandleFocus()

  const label = step.title
  const stepState = step.stepState
  const Icon = step.icon[stepState]
  const subtitle = step.subtitle

  let iconLabel = ''

  switch (stepState) {
    case StepButtonState.COMPLETED:
      iconLabel = 'complété'
      break
    case StepButtonState.CURRENT:
      iconLabel = isWeb ? '' : 'non complété'
      break
    case StepButtonState.DISABLED:
      iconLabel = 'indisponible tant que l‘étape précédente n‘est pas complétée'
      break
    case StepButtonState.RETRY:
      iconLabel = 'à essayer de nouveau'
      break
  }

  const accessibilityLabel = getComputedAccessibilityLabel(label, subtitle, iconLabel)

  const isCurrent = stepState === StepButtonState.CURRENT

  if (stepState === StepButtonState.DISABLED) {
    return (
      <DisabledStepLink
        {...focusProps}
        accessible
        accessibilityRole={AccessibilityRole.LINK}
        accessibilityState={{ disabled: true }}
        accessibilityLabel={accessibilityLabel}
        aria-disabled
        aria-current={isCurrent ? 'step' : undefined}
        tabIndex={isWeb ? 0 : undefined}>
        <ButtonContent
          stepState={stepState}
          label={label}
          subtitle={subtitle}
          Icon={Icon}
          withRightIcon={false}
        />
      </DisabledStepLink>
    )
  }

  if (stepState === StepButtonState.COMPLETED || (!navigateTo && !onPress)) {
    return (
      <DisabledStepLink
        isFocus={false}
        accessible
        accessibilityRole={isWeb ? AccessibilityRole.GROUP : AccessibilityRole.TEXT}
        accessibilityLabel={accessibilityLabel}
        aria-current={isCurrent ? 'step' : undefined}>
        <ButtonContent
          stepState={stepState}
          label={label}
          subtitle={subtitle}
          Icon={Icon}
          withRightIcon={false}
        />
      </DisabledStepLink>
    )
  }

  return navigateTo ? (
    <StyledInternalTouchableLink
      {...focusProps}
      navigateTo={navigateTo}
      onBeforeNavigate={onPress}
      accessibilityLabel={accessibilityLabel}
      aria-current={isCurrent ? 'step' : undefined}>
      <ButtonContent stepState={stepState} label={label} subtitle={subtitle} Icon={Icon} />
    </StyledInternalTouchableLink>
  ) : (
    <StyledTouchableOpacity
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      aria-current={isCurrent ? 'step' : undefined}>
      <ButtonContent
        stepState={stepState}
        label={label}
        subtitle={subtitle}
        Icon={Icon}
        withRightIcon={!!onPress}
      />
    </StyledTouchableOpacity>
  )
}

type ButtonContentProps = {
  stepState: StepButtonState
  label: string
  subtitle?: string
  Icon: FunctionComponent<AccessibleIcon>
  withRightIcon?: boolean
}

const ButtonContent: FunctionComponent<ButtonContentProps> = ({
  stepState,
  label,
  subtitle,
  Icon,
  withRightIcon = true,
}) => {
  const StyleContainer = styleContainer[stepState]

  return (
    <StyleContainer LeftIcon={<Icon />} RightIcon={withRightIcon ? undefined : () => null}>
      <LineClamp lines={2}>
        <StyledButtonText
          {...setTextSemantic('span')}
          $stepState={stepState}
          numberOfLines={isWeb ? undefined : 2}>
          {label}
        </StyledButtonText>
      </LineClamp>
      {subtitle ? (
        <LineClamp lines={1}>
          <StepSubtitle
            {...setTextSemantic('span')}
            $stepState={stepState}
            numberOfLines={isWeb ? undefined : 1}>
            {subtitle}
          </StepSubtitle>
        </LineClamp>
      ) : null}
    </StyleContainer>
  )
}

const lineClampStyle = (lines: number): React.CSSProperties => ({
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: lines,
  overflow: 'hidden',
  textAlign: 'center',
})

const LineClamp = ({ children, lines }: { children: React.ReactNode; lines: number }) =>
  isWeb ? <span style={lineClampStyle(lines)}>{children}</span> : children

const BaseStyleComponent = styled(View)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.s,
  borderRadius: theme.designSystem.size.borderRadius.m,
  flexDirection: 'row',
  alignItems: 'center',
  borderWidth: '1px',
  backgroundColor: theme.designSystem.color.background.default,
}))

type BaseContainerProps = {
  children: React.ReactNode
  LeftIcon?: React.ReactElement
  style?: StyleProp<ViewStyle>
}

const BaseContainer: FunctionComponent<BaseContainerProps> = ({ LeftIcon, style, children }) => (
  <BaseStyleComponent style={style}>
    {LeftIcon ? <IconContainer>{LeftIcon}</IconContainer> : null}
    <ChildrenContainer>{children}</ChildrenContainer>
  </BaseStyleComponent>
)

const CurrentContainer = styled(GenericBanner)(({ theme }) => ({
  height: getSpacing(23),
  paddingVertical: theme.designSystem.size.spacing.s,
  overflow: 'hidden',
  borderColor: theme.designSystem.color.border.default,
}))

const RetryContainer = styled(GenericBanner)(({ theme }) => ({
  height: getSpacing(23),
  paddingVertical: theme.designSystem.size.spacing.s,
  overflow: 'hidden',
  borderColor: theme.designSystem.color.border.default,
}))

const DisabledContainer = styled(BaseContainer)(({ theme }) => ({
  height: getSpacing(22),
  width: '98%',
  borderColor: theme.designSystem.color.border.disabled,
  paddingVertical: theme.designSystem.size.spacing.s,
  paddingRight: theme.designSystem.size.spacing.l,
  overflow: 'hidden',
}))

const CompletedContainer = styled(DisabledContainer)(({ theme }) => ({
  borderColor: theme.designSystem.color.border.disabled,
  borderWidth: '2px',
}))

const styleContainer: Record<StepButtonState, React.ElementType> = {
  [StepButtonState.COMPLETED]: CompletedContainer,
  [StepButtonState.CURRENT]: CurrentContainer,
  [StepButtonState.DISABLED]: DisabledContainer,
  [StepButtonState.RETRY]: RetryContainer,
}

const IconContainer = styled.View(({ theme }) => ({ padding: theme.designSystem.size.spacing.l }))

const DisabledStepLink = styled.View<{ isFocus: boolean }>(({ theme, isFocus }) => ({
  width: '100%',
  justifyContent: 'center',
  flexDirection: 'row',
  borderRadius: theme.designSystem.size.borderRadius.m,
  ...customFocusOutline({ theme, isFocus }),
}))

const ChildrenContainer = styled.View(({ theme }) => ({
  flexDirection: 'column',
  flexShrink: 1,
  flexGrow: 1,
  paddingRight: theme.designSystem.size.spacing.l,
}))

const StyledInternalTouchableLink = styled(InternalTouchableLink).attrs<{ color: ColorsType }>(
  ({ color }) => ({
    hoverUnderlineColor: color,
  })
)<{ isFocus: boolean }>(({ theme, isFocus }) => ({
  width: '100%',
  justifyContent: 'center',
  flexDirection: 'row',
  borderRadius: theme.designSystem.size.borderRadius.m,
  ...customFocusOutline({ theme, isFocus }),
}))

const StyledTouchableOpacity = styledButton(Touchable)(({ theme }) => ({
  width: '100%',
  justifyContent: 'center',
  flexDirection: 'row',
  borderRadius: theme.designSystem.size.borderRadius.m,
  ...customFocusOutline({ theme }),
}))

const StyledButtonText = styled(Typo.BodyAccent)<{ $stepState: StepButtonState }>(
  ({ $stepState, theme }) => ({
    textAlign: 'center',
    color:
      $stepState === StepButtonState.CURRENT || $stepState === StepButtonState.RETRY
        ? theme.designSystem.color.text.default
        : theme.designSystem.color.text.disabled,
  })
)

const StepSubtitle = styled(Typo.BodyAccentXs)<{ $stepState: StepButtonState }>(
  ({ $stepState, theme }) => ({
    textAlign: 'center',
    color:
      $stepState === StepButtonState.CURRENT || $stepState === StepButtonState.RETRY
        ? theme.designSystem.color.text.subtle
        : theme.designSystem.color.text.disabled,
  })
)
