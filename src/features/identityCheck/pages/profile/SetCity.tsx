import React, { FunctionComponent, useState } from 'react'
import { Controller } from 'react-hook-form'
import styled from 'styled-components/native'

import { SetContainer } from 'features/auth/pages/signup/SetContainer'
import { PreValidationSignupNormalStepProps } from 'features/auth/types'
import { CitySearchInput } from 'features/profile/components/CitySearchInput/CitySearchInput'
import { Form } from 'ui/components/Form'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { Invalidate } from 'ui/svg/icons/Invalidate'
import { Typo } from 'ui/theme'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

import { useSetCity } from './useSetCity'

export const SetCity: FunctionComponent<PreValidationSignupNormalStepProps> = ({
  goToNextStep,
}) => {
  const { control, isValid, handleSubmit, onSubmit } = useSetCity(goToNextStep)
  const [isLoadingNotInFrance, setIsLoadingNotInFrance] = useState(false)
  const handleNoFranceResidence = () => {
    setIsLoadingNotInFrance(true)
    goToNextStep({ city: undefined })
    setIsLoadingNotInFrance(false)
  }

  return (
    <SetContainer>
      <Form.MaxWidth>
        <ViewGap gap={6}>
          <Typo.Title3 {...setTextSemantic('h2')}>Renseigne ton code postal</Typo.Title3>
          <Controller
            control={control}
            name="city"
            render={({ field: { value, onChange } }) => (
              <CitySearchInput city={value} onCitySelected={onChange} />
            )}
          />
        </ViewGap>
        <Container>
          <ViewGap gap={4}>
            <Button
              variant="tertiary"
              color="neutral"
              icon={Invalidate}
              wording="Je ne réside pas en France"
              onPress={handleNoFranceResidence}
              isLoading={isLoadingNotInFrance}
            />
            <Button
              type="submit"
              onPress={handleSubmit(onSubmit)}
              wording="Continuer"
              accessibilityLabel="Continuer vers l’étape CGU & Données"
              disabled={!isValid}
            />
          </ViewGap>
        </Container>
      </Form.MaxWidth>
    </SetContainer>
  )
}

const Container = styled.View(({ theme }) => ({
  marginVertical: theme.designSystem.size.spacing.s,
}))
