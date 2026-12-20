import booking from './booking.json' with { type: 'json' }
import slots from './slots.json' with { type: 'json' }
import plans from './plans.json' with { type: 'json' }
import profile from './profile.json' with { type: 'json' }
import rates from './rates.json' with { type: 'json' }
import reminders from './reminders.json' with { type: 'json' }
export const responses = {
  plans: () => plans,
  create: () => plans[0],
  plan: () => plans[0],
  step: (input) => ({ stepId: input.stepId, status: input.status }),
  slots: (input) =>
    slots.filter(
      (s) =>
        (!input.facilityId || s.facilityId === input.facilityId) &&
        (!input.procedureId || s.procedureId === input.procedureId),
    ),
  addSlot: (input) => ({
    ...slots[0],
    slotId: 'S200',
    procedureId: input.procedureId,
    date: input.date,
    packagePrice: Number(input.packagePrice),
  }),
  book: (input) => ({
    ...booking,
    caseId: input.caseId,
    slotId: input.slotId,
    lockedPrice: slots.find((s) => s.slotId === input.slotId)?.packagePrice || booking.lockedPrice,
  }),
  booking: () => booking,
  bookings: () => [booking],
  reminders: () => reminders,
  remind: (input) => ({ title: input.title, date: input.date }),
  profile: () => profile,
  save: (input) => ({ ...profile, ...input }),
  remove: () => ({ deleted: true }),
  rates: () => rates,
  rate: (input) => input,
}
