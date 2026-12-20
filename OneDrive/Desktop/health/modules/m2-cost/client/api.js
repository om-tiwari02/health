import { http, useMocks } from '@base/http'
import { responses } from '../mocks/responses'
export function useApi() {
  const mock = useMocks()
  return {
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
  }
}
