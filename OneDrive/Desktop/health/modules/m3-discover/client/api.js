import { useMemo } from 'react'
import { http, useMocks } from '@base/http'
import { responses } from '../mocks/responses'
export function useApi() {
  const mock = useMocks()
  return useMemo(
    () => ({
      directions: (input) => http.post('/discover/directions', input),
      list: async (input = {}) =>
        mock
          ? structuredClone(responses.list(input))
          : http.get('/discover/facilities?' + new URLSearchParams(input)),
      detail: async (input = {}) =>
        mock
          ? structuredClone(responses.detail(input))
          : http.get(
              '/discover/facilities/' +
                encodeURIComponent(input.id) +
                '?' +
                new URLSearchParams(input),
            ),
      compare: async (input = {}) =>
        mock ? structuredClone(responses.compare(input)) : http.post('/discover/compare', input),
      rank: async (input = {}) =>
        mock ? structuredClone(responses.rank(input)) : http.post('/discover/rank', input),
    }),
    [mock],
  )
}
