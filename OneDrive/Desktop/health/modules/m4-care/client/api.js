import { http, useMocks } from '@base/http'
import { responses } from '../mocks/responses'
export function useApi() {
  const mock = useMocks()
  return {
    mock,
    catalog: async () =>
      mock
        ? {
            procedures: (await import('../mocks/procedures.json')).default,
            facilities: (await import('../mocks/facilities.json')).default,
          }
        : http.get('/catalog'),
    details: async ({ id }) =>
      mock
        ? {
            booking: responses.booking({ id }),
            slot: (await import('../mocks/slot.json')).default,
          }
        : http.get('/care/booking-details/' + encodeURIComponent(id)),
    plans: async (input = {}) =>
      mock
        ? structuredClone(responses.plans(input))
        : http.get('/care/plans?' + new URLSearchParams(input)),
    create: async (input = {}) =>
      mock ? structuredClone(responses.create(input)) : http.post('/care/plans', input),
    plan: async (input = {}) =>
      mock
        ? structuredClone(responses.plan(input))
        : http.get('/care/plans/' + encodeURIComponent(input.id)),
    step: async (input = {}) =>
      mock
        ? structuredClone(responses.step(input))
        : http.patch(
            '/care/plans/' +
              encodeURIComponent(input.id) +
              '/steps/' +
              encodeURIComponent(input.stepId),
            input,
          ),
    offers: async (input = {}) =>
      mock
        ? { offers: structuredClone(responses.slots(input)), matched: true }
        : http.get('/care/offers?' + new URLSearchParams(input)),
    slots: async (input = {}) =>
      mock
        ? structuredClone(responses.slots(input))
        : http.get('/care/slots?' + new URLSearchParams(input)),
    hospital: async () =>
      mock
        ? { procedures: (await import('../mocks/procedures.json')).default }
        : http.get('/care/hospital'),
    changeSlot: async (id, status) =>
      mock ? { status } : http.patch('/care/slots/' + encodeURIComponent(id), { status }),
    complete: (id) => http.patch('/care/bookings/' + encodeURIComponent(id) + '/complete', {}),
    review: (id, rating) =>
      http.patch('/care/bookings/' + encodeURIComponent(id) + '/rating', {
        attended: true,
        rating,
      }),
    bill: async (id, billAmount) =>
      mock
        ? { billAmount }
        : http.patch('/care/bookings/' + encodeURIComponent(id) + '/bill', { billAmount }),
    addSlot: async (input = {}) =>
      mock ? structuredClone(responses.addSlot(input)) : http.post('/care/slots', input),
    book: async (input = {}) =>
      mock ? structuredClone(responses.book(input)) : http.post('/care/bookings', input),
    booking: async (input = {}) =>
      mock
        ? structuredClone(responses.booking(input))
        : http.get('/care/bookings/' + encodeURIComponent(input.id)),
    bookings: async (input = {}) =>
      mock
        ? structuredClone(responses.bookings(input))
        : http.get('/care/bookings?' + new URLSearchParams(input)),
    reminders: async (input = {}) =>
      mock
        ? structuredClone(responses.reminders(input))
        : http.get('/care/reminders?' + new URLSearchParams(input)),
    remind: async (input = {}) =>
      mock ? structuredClone(responses.remind(input)) : http.post('/care/reminders', input),
    profile: async (input = {}) =>
      mock
        ? structuredClone(responses.profile(input))
        : http.get('/care/profile?' + new URLSearchParams(input)),
    save: async (input = {}) =>
      mock ? structuredClone(responses.save(input)) : http.patch('/care/profile', input),
    remove: async (input = {}) =>
      mock ? structuredClone(responses.remove(input)) : http.delete('/care/profile', input),
    rates: async (input = {}) =>
      mock
        ? structuredClone(responses.rates(input))
        : http.get('/care/rates?' + new URLSearchParams(input)),
    rate: async (input = {}) =>
      mock ? structuredClone(responses.rate(input)) : http.patch('/care/rates', input),
  }
}
