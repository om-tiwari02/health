import patientCase from './patientCase.json' with { type: 'json' }
import reply from './reply.json' with { type: 'json' }
import report from './report.json' with { type: 'json' }
import drugs from './drugs.json' with { type: 'json' }
import nearby from './nearby.json' with { type: 'json' }
export const responses = {
  chat: () => reply,
  create: (input) => ({
    ...patientCase,
    problemText: input.problemText || patientCase.problemText,
    budget: Number(input.budget) || patientCase.budget,
    city: input.city || patientCase.city,
    language: input.language || 'en',
  }),
  caseById: (input) => ({ ...patientCase, caseId: input.id }),
  report: () => report,
  schemes: () => patientCase.eligibleSchemes,
  generic: () => drugs,
  emergency: () => nearby,
}
