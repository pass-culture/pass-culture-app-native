import { yupResolver } from '@hookform/resolvers/yup'
import { debounce } from 'lodash'
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { AccessibilityInfo, Keyboard, Platform } from 'react-native'
import styled from 'styled-components/native'
import { object, string } from 'yup'

import { AddressSuggestions } from 'features/identityCheck/components/AddressSuggestions'
import { IdentityCheckError } from 'features/identityCheck/pages/profile/errors'
import { eventMonitoring } from 'libs/monitoring/services'
import { useCitiesByPostalCodeQuery } from 'libs/place/queries/useCitiesByPostalCodeQuery'
import { SuggestedCity } from 'libs/place/types'
import { useIneligiblePostalCodes } from 'queries/settings/useSettings'
import { Form } from 'ui/components/Form'
import { HiddenAccessibleText } from 'ui/components/HiddenAccessibleText'
import { InputError } from 'ui/components/inputs/InputError'
import { RequiredIndicator } from 'ui/components/inputs/types'
import { Spinner } from 'ui/components/Spinner'
import { Banner } from 'ui/designSystem/Banner/Banner'
import { SearchInput } from 'ui/designSystem/SearchInput/SearchInput'
import { showErrorSnackBar } from 'ui/designSystem/Snackbar/snackBar.store'
import { useSuggestionsCombobox } from 'ui/hooks/useSuggestionsCombobox'
import { Error } from 'ui/svg/icons/Error'

const keyExtractor = ({ name, code, postalCode }: SuggestedCity) => `${name}-${code}-${postalCode}`

type CitySearchInputProps = {
  city?: SuggestedCity
  onCitySelected?: (city?: SuggestedCity) => void
  label?: string
  requiredIndicator?: RequiredIndicator
}

type PostalCodeForm = { postalCode: string }

export const CitySearchInput = ({
  city,
  onCitySelected,
  label,
  requiredIndicator,
}: CitySearchInputProps) => {
  const selectedCityId = useId()
  const { data: ineligiblePostalCodes } = useIneligiblePostalCodes()
  const [postalCodeQuery, setPostalCodeQuery] = useState<string>(city?.postalCode ?? '')
  const [isPostalCodeIneligible, setIsPostalCodeIneligible] = useState(false)
  const debouncedSetPostalCode = useRef(debounce(setPostalCodeQuery, 500)).current
  const {
    data: cities = [],
    isLoading,
    isError,
    isSuccess,
  } = useCitiesByPostalCodeQuery(postalCodeQuery)

  const {
    control,
    handleSubmit,
    watch,
    setError,
    reset: resetForm,
  } = useForm<PostalCodeForm>({
    resolver: yupResolver(object().shape({ postalCode: string() })),
    defaultValues: { postalCode: city?.postalCode ?? '' },
  })
  const postalCodeValue = useWatch({ control, name: 'postalCode' })
  const cityMatchesPostalCode = postalCodeValue
    ? city?.postalCode === postalCodeValue
    : !city?.postalCode
  const selectedCityLabel =
    city?.name && cityMatchesPostalCode ? `Ville sélectionnée\u00a0: ${city.name}` : undefined
  const matchingCities = isSuccess && postalCodeValue === postalCodeQuery ? cities : []
  const selectedCity = selectedCityLabel ? city : undefined
  const matchingSelectedCity = selectedCity
    ? matchingCities.find(
        (option) =>
          option.name === selectedCity.name &&
          (!selectedCity.code || option.code === selectedCity.code)
      )
    : undefined
  const cityOptions =
    selectedCity && !matchingSelectedCity ? [selectedCity, ...matchingCities] : matchingCities
  const selectedKey = selectedCity ? keyExtractor(matchingSelectedCity ?? selectedCity) : undefined

  useEffect(
    function reportCitySearchErrors() {
      if (isSuccess) {
        const isEmpty = cities.length === 0
        if (isEmpty)
          setError('postalCode', {
            message:
              'Ce code postal est introuvable. Réessaye un autre code postal ou renseigne un arrondissement (ex: 75001).',
          })
      }
      if (isError) {
        showErrorSnackBar(
          'Nous avons eu un problème pour trouver la ville associée à ton code postal. Réessaie plus tard.'
        )
        eventMonitoring.captureException(
          new IdentityCheckError('Failed to fetch data from API: https://geo.api.gouv.fr/communes')
        )
      }
    },
    [isSuccess, isError, cities.length, setError]
  )

  const onSubmit = useCallback(
    ({ postalCode }: PostalCodeForm) => {
      onCitySelected?.()
      debouncedSetPostalCode(postalCode)
    },
    [debouncedSetPostalCode, onCitySelected]
  )

  const handlePostalCodeChange = (postalCode: string) => {
    setPostalCodeQuery(postalCode)
    if (ineligiblePostalCodes) {
      setIsPostalCodeIneligible(ineligiblePostalCodes.includes(postalCode))
    }
  }

  useEffect(
    function searchCitiesWhenPostalCodeChanges() {
      const subscription = watch(() => handleSubmit(onSubmit)())
      return () => subscription.unsubscribe()
    },
    [onSubmit, handleSubmit, watch]
  )

  const onPressOption = (cityKey: string) => {
    if (isPostalCodeIneligible) return
    const option = cityOptions.find(
      (suggestedCity: SuggestedCity) => keyExtractor(suggestedCity) === cityKey
    )
    onCitySelected?.(option)
    if (Platform.OS !== 'web') Keyboard.dismiss()
    if (Platform.OS === 'ios' && option) {
      AccessibilityInfo.announceForAccessibility(`Ville sélectionnée\u00a0: ${option.name}`)
    }
  }

  const resetSearch = () => {
    resetForm({ postalCode: '' })
    setPostalCodeQuery('')
    setIsPostalCodeIneligible(false)
    onCitySelected?.()
    combobox.close()
  }

  const combobox = useSuggestionsCombobox({
    keys: cityOptions.map(keyExtractor),
    query: postalCodeValue,
    ready:
      !isPostalCodeIneligible &&
      (!!selectedCity ||
        (isSuccess &&
          !isLoading &&
          postalCodeValue === postalCodeQuery &&
          postalCodeQuery.length >= 5)),
    keepOpen: !!selectedCity,
    onSelect: onPressOption,
  })

  useEffect(
    function cancelPendingPostalCodeSearch() {
      return () => debouncedSetPostalCode.cancel()
    },
    [debouncedSetPostalCode]
  )

  return (
    <React.Fragment>
      <Form.MaxWidth>
        <Controller
          control={control}
          name="postalCode"
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <StyledView>
              <SearchInput
                {...combobox.inputProps}
                onChangeText={(text) => {
                  combobox.onQueryChange()
                  onChange(text)
                  handlePostalCodeChange(text)
                }}
                value={value}
                label={label ?? 'Indique ton code postal et choisis ta ville'}
                description="Exemple&nbsp;: 75017"
                onClear={resetSearch}
                keyboardType="number-pad"
                accessibilityHint={
                  [Platform.OS === 'web' ? undefined : selectedCityLabel, error?.message]
                    .filter(Boolean)
                    .join(' - ') || undefined
                }
                aria-describedby={
                  Platform.OS === 'web' && selectedCityLabel ? selectedCityId : undefined
                }
                testID="Entrée pour la ville"
                autoComplete="postal-code"
                requiredIndicator={requiredIndicator}
              />
              <InputError errorMessage={error?.message} numberOfSpacesTop={2} visible={!!error} />
              {Platform.OS === 'web' ? (
                <HiddenAccessibleText nativeID={selectedCityId} aria-live="polite">
                  {selectedCityLabel}
                </HiddenAccessibleText>
              ) : null}
            </StyledView>
          )}
        />
      </Form.MaxWidth>
      {isPostalCodeIneligible ? (
        <InfoBannerContainer>
          <Banner
            Icon={Error}
            label="Malheureusement, ton code postal correspond à une zone qui n’est pas éligible au pass Culture."
          />
        </InfoBannerContainer>
      ) : (
        <React.Fragment>
          {isLoading ? <Spinner /> : null}
          <AddressSuggestions
            category="Villes"
            options={cityOptions.map((cityOption) => ({
              key: keyExtractor(cityOption),
              label: cityOption.name,
              selected: keyExtractor(cityOption) === selectedKey,
            }))}
            isOpen={combobox.isOpen}
            listboxId={combobox.listboxId}
            activeKey={combobox.activeKey}
            getOptionId={combobox.getOptionId}
            onSelect={combobox.select}
            announcement={combobox.announcement}
            query={postalCodeValue}
          />
        </React.Fragment>
      )}
    </React.Fragment>
  )
}

const InfoBannerContainer = styled.View(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.l,
}))

const StyledView = styled.View(({ theme }) => ({ marginBottom: theme.designSystem.size.spacing.s }))
