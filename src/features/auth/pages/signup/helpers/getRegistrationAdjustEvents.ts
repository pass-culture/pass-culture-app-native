import { AdjustEvents } from 'shared/adjust/adjustEvents'

const REGISTRATION_EVENTS_BY_AGE: Partial<Record<number, AdjustEvents[]>> = {
  15: [
    AdjustEvents.UNDERAGE_REGISTRATION,
    AdjustEvents.REGISTRATION_1518,
    AdjustEvents.REGISTRATION_15,
  ],
  16: [
    AdjustEvents.UNDERAGE_REGISTRATION,
    AdjustEvents.REGISTRATION_1518,
    AdjustEvents.REGISTRATION_16,
  ],
  17: [
    AdjustEvents.UNDERAGE_REGISTRATION,
    AdjustEvents.REGISTRATION_1518,
    AdjustEvents.REGISTRATION_17,
  ],
  18: [AdjustEvents.REGISTRATION_1518, AdjustEvents.REGISTRATION_18],
}

export const getRegistrationAdjustEvents = (userAge?: number): AdjustEvents[] => {
  const ageEvents = userAge === undefined ? undefined : REGISTRATION_EVENTS_BY_AGE[userAge]
  return [AdjustEvents.REGISTRATION, ...(ageEvents ?? [])]
}
