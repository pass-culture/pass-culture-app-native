import styled from 'styled-components'

// react-native-calendars renders days as <button>, whose outline is reset globally in index.html:
// the native focus ring is restored so available days match the (non-button) past days
export const CalendarDaysFocusOutline = styled.div({
  display: 'contents',
  '& button:focus-visible': { outline: 'revert' },
})
