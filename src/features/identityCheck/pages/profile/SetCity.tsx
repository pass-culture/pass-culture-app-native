import React, { FunctionComponent, useState } from 'react'
import { Controller } from 'react-hook-form'
import { object, string } from 'yup'

import { SetContainer } from 'features/auth/pages/signup/SetContainer'
import { PreValidationSignupNormalStepProps } from 'features/auth/types'
import { CitySearchInput } from 'features/profile/components/CitySearchInput/CitySearchInput'
import { SuggestedCity } from 'libs/place/types'
import { Form } from 'ui/components/Form'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { Typo } from 'ui/theme'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

import { useSetCity } from './useSetCity'

export type CityForm = { city: SuggestedCity }

export const cityResolver = object().shape({
  city: object()
    .shape({
      name: string().required(),
      code: string().required(),
      postalCode: string().required(),
    })
    .required(),
})

export const SetCity: FunctionComponent<PreValidationSignupNormalStepProps> = ({
  goToNextStep,
}) => {
  const { control, isValid, handleSubmit, onSubmit } = useSetCity(goToNextStep)
  const [isLoadingNotInFrance, setIsLoadingNotInFrance] = useState(false)

  const handleNoFranceResidence = async () => {
    if (goToNextStep) {
      setIsLoadingNotInFrance(true)
      goToNextStep({ city: undefined })
      setIsLoadingNotInFrance(false)
    }
  }

  return (
    <SetContainer>
      <Form.MaxWidth>
        <ViewGap gap={5}>
          <Typo.Title3 {...setTextSemantic('h2')}>Renseigne ton code postal</Typo.Title3>
          <Controller
            control={control}
            name="city"
            render={({ field: { value, onChange } }) => (
              <CitySearchInput city={value} onCitySelected={onChange} />
            )}
          />
        </ViewGap>

        <ViewGap gap={4}>
          <Button
            variant="tertiary"
            color="neutral"
            wording="Je ne réside pas en France"
            onPress={handleNoFranceResidence}
            isLoading={isLoadingNotInFrance}
          />
          <Button
            type="submit"
            onPress={handleSubmit(onSubmit)}
            wording="Continuer"
            accessibilityLabel="Continuer vers l’adresse"
            disabled={!isValid}
          />
        </ViewGap>
      </Form.MaxWidth>
    </SetContainer>
  )
}
