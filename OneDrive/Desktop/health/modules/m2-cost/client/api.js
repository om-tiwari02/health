import { useMemo } from 'react'
import { http, useMocks } from '@base/http'
import { responses } from '../mocks/responses'
export function useApi() {
  const mock = useMocks()
  return useMemo(
    () => ({
      savings: async ({ id }) =>
        mock
          ? { estimate: responses.read({ id }), best: null, savings: 0 }
          : http.get('/cost/savings/' + encodeURIComponent(id)),
      create: async (input = {}) =>
        mock ? structuredClone(responses.create(input)) : http.post('/cost/estimate', input),
      read: async (input = {}) =>
        mock
          ? structuredClone(responses.read(input))
          : http.get('/cost/estimate/' + encodeURIComponent(input.id)),
      options: async (input = {}) =>
        mock
          ? structuredClone(responses.options(input))
          : http.get('/cost/procedures?' + new URLSearchParams(input)),
      audit: async (input = {}) =>
        mock ? structuredClone(responses.audit(input)) : http.post('/cost/audit', input),
      review: async (input = {}) =>
        mock
          ? structuredClone(responses.review(input))
          : http.get('/cost/audit/' + encodeURIComponent(input.id)),
    }),
    [mock],
  )
}
