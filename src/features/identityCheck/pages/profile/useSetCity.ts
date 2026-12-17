import { yupResolver } from '@hookform/resolvers/yup'
import { useForm } from 'react-hook-form'
import { object, string } from 'yup'

import { CityForm } from 'features/identityCheck/pages/profile/SetCityBeforeAddress'

export const signupCityResolver = object().shape({
  city: object()
    .shape({
      name: string().required(),
      code: string().required(),
      postalCode: string().required(),
    })
    .nullable(),
})

export const useSetCity = (goToNextStep?: (data) => void) => {
  const {
    control,
    formState: { isValid },
    handleSubmit,
  } = useForm<CityForm>({
    mode: 'onChange',
    resolver: yupResolver(signupCityResolver),
    defaultValues: { city: undefined },
  })

  const onSubmit = ({ city }: CityForm) => {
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
