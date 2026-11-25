import { getRegistrationAdjustEvents } from 'features/auth/pages/signup/helpers/getRegistrationAdjustEvents'
import { AdjustEvents } from 'shared/adjust/adjustEvents'

type AdjustEventName = keyof typeof AdjustEvents

describe('getRegistrationAdjustEvents', () => {
  it.each`
    age          | events
    ${undefined} | ${['REGISTRATION']}
    ${14}        | ${['REGISTRATION']}
    ${15}        | ${['REGISTRATION', 'UNDERAGE_REGISTRATION', 'REGISTRATION_1518', 'REGISTRATION_15']}
    ${16}        | ${['REGISTRATION', 'UNDERAGE_REGISTRATION', 'REGISTRATION_1518', 'REGISTRATION_16']}
    ${17}        | ${['REGISTRATION', 'UNDERAGE_REGISTRATION', 'REGISTRATION_1518', 'REGISTRATION_17']}
    ${18}        | ${['REGISTRATION', 'REGISTRATION_1518', 'REGISTRATION_18']}
    ${19}        | ${['REGISTRATION']}
  `(
    'should return $events when user age is $age',
    ({ age, events }: { age?: number; events: AdjustEventName[] }) => {
      expect(getRegistrationAdjustEvents(age)).toEqual(events.map((name) => AdjustEvents[name]))
    }
  )
})
