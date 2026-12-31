import { yupResolver } from '@hookform/resolvers/yup'
import { useForm } from 'react-hook-form'
import { object, string } from 'yup'

import { CityForm } from 'features/identityCheck/pages/profile/SetCityBeforeAddress'
import { cityActions, useCity } from 'features/identityCheck/pages/profile/store/cityStore'

const setCityResolver = object().shape({
  city: object()
    .shape({
      name: string().required(),
      code: string().required(),
      postalCode: string().required(),
    })
    .nullable(),
})

export const useSetCity = (goToNextStep?: (data) => void) => {
  const storedCity = useCity()

  const {
    control,
    formState: { isValid },
    handleSubmit,
  } = useForm<CityForm>({
    mode: 'onChange',
    resolver: yupResolver(setCityResolver),
    defaultValues: { city: storedCity ?? undefined },
  })

  const onSubmit = ({ city }: CityForm) => {
    cityActions.setCity(city)

    if (goToNextStep) {
      goToNextStep({ city })
    }
  }

  return {
    control,
    isValid,
    handleSubmit,
    onSubmit,
  }
}
