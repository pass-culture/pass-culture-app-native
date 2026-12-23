import { yupResolver } from '@hookform/resolvers/yup'
import { addMonths, addYears, format, parse } from 'date-fns'
import React, { ComponentProps, FunctionComponent, useCallback, useMemo, useState } from 'react'
import { SetValueConfig, useForm, useWatch } from 'react-hook-form'
import { Platform, View } from 'react-native'
import { CalendarList, DateData, LocaleConfig } from 'react-native-calendars'
import styled, { useTheme } from 'styled-components/native'
import { v4 as uuidv4 } from 'uuid'

import { SearchCustomModalHeader } from 'features/search/components/SearchCustomModalHeader'
import { SearchFixedModalBottom } from 'features/search/components/SearchFixedModalBottom'
import { useSearch } from 'features/search/context/SearchWrapper'
import { FilterBehaviour } from 'features/search/enums'
import { getCalendarFormData } from 'features/search/helpers/getCalendarFormData/getCalendarFormData'
import { getMarkedDates } from 'features/search/helpers/getMarkedDates/getMarkedDates'
import { getPastScrollRange } from 'features/search/helpers/getPastScrollRange/getPastScrollRange'
import { getCalendarSchema } from 'features/search/helpers/schema/calendarSchema/getCalendarSchema'
import { CalendarDaysFocusOutline } from 'features/search/pages/modals/CalendarModal/CalendarDaysFocusOutline'
import { CalendarFilterId, CalendarModalFormData, SearchState } from 'features/search/types'
import { capitalize } from 'libs/formatter/capitalize'
import { DAYS, dayNamesShort } from 'shared/date/days'
import { CAPITALIZED_MONTHS, CAPITALIZED_SHORT_MONTHS } from 'shared/date/months'
import { FilterButtonList, FilterButtonListItem } from 'ui/components/FilterButtonList'
import { AppModal } from 'ui/components/modals/AppModal'
import { Close } from 'ui/svg/icons/Close'

export type CalendarModalProps = {
  title: string
  accessibilityLabel: string
  isVisible: boolean
  hideModal: () => void
  filterBehaviour: FilterBehaviour
  onClose?: VoidFunction
}

LocaleConfig.locales['fr'] = {
  monthNames: [...CAPITALIZED_MONTHS],
  monthNamesShort: [...CAPITALIZED_SHORT_MONTHS],
  dayNames: [...DAYS],
  dayNamesShort,
}
LocaleConfig.defaultLocale = 'fr'

const titleId = uuidv4()

export const CalendarModal: FunctionComponent<CalendarModalProps> = ({
  title,
  accessibilityLabel,
  isVisible,
  hideModal,
  filterBehaviour,
  onClose,
}) => {
  const [today] = useState(() => new Date())
  const twoYearsLater = addYears(today, 2)
  const nextMonth = addMonths(today, 1)
  const nextMonthName = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(nextMonth)

  const { modal, designSystem, isMobileViewport, isDesktopViewport } = useTheme()
  const { searchState, dispatch } = useSearch()

  const defaultValues = useMemo(() => {
    return {
      selectedStartDate: searchState.beginningDatetime
        ? new Date(searchState.beginningDatetime)
        : undefined,
      selectedEndDate: searchState.endingDatetime
        ? new Date(searchState.endingDatetime)
        : undefined,
      selectedFilterMode: searchState.calendarFilterId,
    }
  }, [searchState.beginningDatetime, searchState.calendarFilterId, searchState.endingDatetime])

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting, isValid },
    getValues,
  } = useForm<CalendarModalFormData>({
    mode: 'onChange',
    resolver: yupResolver(getCalendarSchema()),
    defaultValues,
  })
  const [selectedStartDate, selectedEndDate, selectedFilterMode] = useWatch({
    control,
    name: ['selectedStartDate', 'selectedEndDate', 'selectedFilterMode'],
  })

  const markedDates = useMemo(
    () =>
      getMarkedDates(selectedStartDate, selectedEndDate, {
        backgroundColor: designSystem.color.background.brandPrimary,
        textColor: designSystem.color.text.inverted,
      }),
    [
      designSystem.color.background.brandPrimary,
      designSystem.color.text.inverted,
      selectedEndDate,
      selectedStartDate,
    ]
  )

  const closeModal = useCallback(() => {
    reset(defaultValues)
    hideModal()
  }, [defaultValues, hideModal, reset])

  const handleClose = useCallback(() => {
    closeModal()
    onClose?.()
  }, [closeModal, onClose])

  const onResetPress = useCallback(() => {
    reset(
      {
        selectedStartDate: undefined,
        selectedEndDate: undefined,
        selectedFilterMode: undefined,
      },
      { keepDefaultValues: true }
    )

    dispatch({
      type: 'SET_STATE',
      payload: {
        ...searchState,
        beginningDatetime: undefined,
        endingDatetime: undefined,
        calendarFilterId: undefined,
      },
    })
  }, [dispatch, reset, searchState])

  const search = useCallback(
    (formData: CalendarModalFormData) => {
      const { selectedStartDate, selectedEndDate } = formData
      const additionalSearchState: SearchState = {
        ...searchState,
        beginningDatetime: selectedStartDate ? selectedStartDate.toISOString() : undefined,
        endingDatetime: selectedEndDate ? selectedEndDate.toISOString() : undefined,
        calendarFilterId: formData.selectedFilterMode,
      }

      dispatch({ type: 'SET_STATE', payload: additionalSearchState })
      hideModal()
    },
    [hideModal, searchState, dispatch]
  )

  const onSubmit = handleSubmit(search)

  /**
   * Helper to avoid using `setValue(x, y, { shouldValidate: true })`
   * since it's repetitive.
   */
  const setValueWithValidation = useCallback(
    <FieldName extends keyof CalendarModalFormData>(
      fieldName: FieldName,
      value: CalendarModalFormData[FieldName],
      options?: Omit<SetValueConfig, 'shouldValidate'>
    ) => {
      setValue(fieldName, value as never, { shouldValidate: true, ...options })
    },
    [setValue]
  )

  const onFilterButtonPress = (id: CalendarFilterId) => {
    const isApplied = getValues('selectedFilterMode') === id

    if (isApplied) {
      reset({
        selectedStartDate: undefined,
        selectedEndDate: undefined,
        selectedFilterMode: undefined,
      })
      return
    }

    const values = getCalendarFormData(id, today, nextMonth)
    setValueWithValidation('selectedStartDate', values.selectedStartDate)
    setValueWithValidation('selectedEndDate', values.selectedEndDate)
    setValueWithValidation('selectedFilterMode', id)
  }

  const filterButtonListItems: FilterButtonListItem[] = [
    {
      label: 'Aujourd’hui',
      onPress: () => onFilterButtonPress('today'),
      isApplied: selectedFilterMode === 'today',
      testID: 'today',
    },
    {
      label: 'Cette semaine',
      onPress: () => onFilterButtonPress('thisWeek'),
      isApplied: selectedFilterMode === 'thisWeek',
      testID: 'thisWeek',
    },
    {
      label: 'Ce week-end',
      onPress: () => onFilterButtonPress('thisWeekend'),
      isApplied: selectedFilterMode === 'thisWeekend',
      testID: 'thisWeekend',
    },
    {
      label: 'Ce mois-ci',
      onPress: () => onFilterButtonPress('thisMonth'),
      isApplied: selectedFilterMode === 'thisMonth',
      testID: 'thisMonth',
    },
    {
      label: capitalize(nextMonthName),
      onPress: () => onFilterButtonPress('nextMonth'),
      isApplied: selectedFilterMode === 'nextMonth',
      testID: 'nextMonth',
    },
  ]

  const onDayPress = (date: DateData) => {
    if (selectedFilterMode) {
      setValueWithValidation('selectedFilterMode', undefined)
    }

    const selectedDate = parse(date.dateString, 'yyyy-MM-dd', new Date())

    if (!selectedStartDate || selectedEndDate || selectedDate < selectedStartDate) {
      setValueWithValidation('selectedStartDate', selectedDate)
      setValueWithValidation('selectedEndDate', undefined)
    } else {
      setValueWithValidation('selectedEndDate', selectedDate)
    }
  }

  const disabled = !isValid || isSubmitting
  const shouldDisplayBackButton = filterBehaviour === FilterBehaviour.APPLY_WITHOUT_SEARCHING
  const hasDefaultValues = !selectedStartDate && !selectedEndDate

  return (
    <AppModal
      visible={isVisible}
      customModalHeader={
        <SearchCustomModalHeader
          titleId={titleId}
          title={title}
          onGoBack={closeModal}
          onClose={handleClose}
          shouldDisplayBackButton={shouldDisplayBackButton}
          shouldDisplayCloseButton
        />
      }
      title={title}
      isUpToStatusBar
      noPadding
      modalSpacing={modal.spacing.MD}
      rightIconAccessibilityLabel={accessibilityLabel}
      rightIcon={Close}
      onRightIconPress={closeModal}
      fixedModalBottom={
        <SearchFixedModalBottom
          onSearchPress={onSubmit}
          onResetPress={onResetPress}
          isSearchDisabled={disabled}
          filterBehaviour={filterBehaviour}
          isResetDisabled={hasDefaultValues}
        />
      }
      scrollEnabled={false}>
      <View>
        <FilterButtonList
          items={filterButtonListItems}
          horizontal={isMobileViewport}
          contentContainerStyle={
            isDesktopViewport ? { marginHorizontal: designSystem.size.spacing.s } : undefined
          }
        />
      </View>
      <CalendarDaysFocusOutline>
        <StyledCalendarList
          current={
            searchState.beginningDatetime
              ? format(new Date(searchState.beginningDatetime), 'yyyy-MM-dd')
              : format(today, 'yyyy-MM-dd')
          }
          minDate={format(today, 'yyyy-MM-dd')}
          maxDate={format(twoYearsLater, 'yyyy-MM-dd')}
          futureScrollRange={12} // 1 year to have scrolling
          pastScrollRange={
            searchState.beginningDatetime
              ? getPastScrollRange(new Date(searchState.beginningDatetime), today)
              : 0
          }
          markingType="period" // to have visible period
          onDayPress={onDayPress}
          markedDates={markedDates}
          testID="calendar"
          firstDay={1}
          customProps={{ marginTop: designSystem.size.spacing.l }}
          calendarTheme={{
            // UX decision: align with disabled background token for the muted state
            textDisabledColor: designSystem.color.background.disabled,
            calendarBackground: designSystem.color.background.default,
            dayTextColor: designSystem.color.text.default,
            todayTextColor: designSystem.color.text.default,
            monthTextColor: designSystem.color.text.default,
            textSectionTitleColor: designSystem.color.text.subtle,
            backgroundColor: designSystem.color.background.default,
            textDayFontFamily:
              Platform.OS === 'ios'
                ? designSystem.typography.bodyItalic.fontFamily
                : designSystem.typography.body.fontFamily,
            textMonthFontFamily:
              Platform.OS === 'ios'
                ? designSystem.typography.bodyItalic.fontFamily
                : designSystem.typography.body.fontFamily,
            textDayHeaderFontFamily:
              Platform.OS === 'ios'
                ? designSystem.typography.bodyItalic.fontFamily
                : designSystem.typography.body.fontFamily,
            textDayFontWeight: 500,
            textMonthFontWeight: 500,
            textDayHeaderFontWeight: 500,
            todayButtonFontWeight: 600,
          }}
        />
      </CalendarDaysFocusOutline>
    </AppModal>
  )
}

// styled-components consumes the `theme` prop and does not forward it, so it is passed under another name
type CalendarListProps = ComponentProps<typeof CalendarList>

const CalendarListWithTheme = ({
  calendarTheme,
  ...props
}: CalendarListProps & { calendarTheme?: CalendarListProps['theme'] }) => (
  <CalendarList {...props} theme={calendarTheme} />
)

const StyledCalendarList = styled(CalendarListWithTheme).attrs<{
  customProps?: { marginTop: number }
}>(({ customProps }) => ({
  calendarStyle: {
    width: '100%',
  },
  marginTop: customProps?.marginTop,
}))``
