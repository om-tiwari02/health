import { http, useMocks } from '@base/http'
import { responses } from '../mocks/responses'
export function useApi() {
  const mock = useMocks()
  return {
    mock,
    procedures: async () =>
      mock ? (await import('../mocks/procedures.json')).default : http.get('/intake/procedures'),
    cases: async () => (mock ? [] : http.get('/intake/cases')),
    chat: async (input = {}) =>
      mock && input.provider !== 'groq'
        ? structuredClone(responses.chat(input))
        : http.post('/intake/chat', input),
    create: async (input = {}) =>
      mock ? structuredClone(responses.create(input)) : http.post('/intake/cases', input),
    caseById: async (input = {}) =>
      mock
        ? structuredClone(responses.caseById(input))
        : http.get('/intake/cases/' + encodeURIComponent(input.id)),
    report: async (input = {}) =>
      mock && input.provider !== 'groq'
        ? structuredClone(responses.report(input))
        : http.post('/intake/reports', input),
    guide: async (caseId) =>
      mock
        ? { screening: {}, guides: [], procedureId: '' }
        : http.get('/intake/scheme-guide/' + encodeURIComponent(caseId)),
    schemes: async (input = {}) =>
      mock
        ? structuredClone(responses.schemes(input))
        : http.get('/intake/eligibility/' + encodeURIComponent(input.caseId)),
    generic: async (input = {}) =>
      mock
        ? structuredClone(responses.generic(input))
        : http.get('/intake/generic?' + new URLSearchParams(input)),
    emergency: async (input = {}) =>
      mock
        ? structuredClone(responses.emergency(input))
        : http.get('/intake/emergency?' + new URLSearchParams(input)),
  }
}
