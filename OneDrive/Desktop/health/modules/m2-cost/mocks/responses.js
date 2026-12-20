import patientCase from './patientCase.json' with { type: 'json' }
import booking from './booking.json' with { type: 'json' }
import estimate from './estimate.json' with { type: 'json' }
import procedures from './procedures.json' with { type: 'json' }
import audit from './audit.json' with { type: 'json' }
export const responses = {
  create: (input) => ({
    ...estimate,
    caseId: input.caseId || estimate.caseId,
    procedureId: input.procedureId || estimate.procedureId,
  }),
  read: (input) => ({ ...estimate, estimateId: input.id }),
  options: () => ({ procedures, patientCase, booking }),
  audit: () => audit,
  review: () => audit,
}
