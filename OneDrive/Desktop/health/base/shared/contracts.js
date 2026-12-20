// FROZEN. Changes need project lead approval.
/** @typedef {Object} PatientCase
 * @property {string} caseId
 * @property {string} userId
 * @property {string} problemText
 * @property {'en'|'hi'} language
 * @property {string} specialty
 * @property {string} procedureId
 * @property {'emergency'|'soon'|'planned'} urgency
 * @property {number} budget
 * @property {string} city
 * @property {string} reportSummary
 * @property {Array<{name:string,reason:string}>} eligibleSchemes
 */
/** @type {PatientCase} */
export const examplePatientCase = {
  caseId: 'C101',
  userId: 'demo-patient',
  problemText: 'I would like to compare cataract surgery costs.',
  language: 'en',
  specialty: 'Ophthalmology',
  procedureId: 'P1',
  urgency: 'planned',
  budget: 20000,
  city: 'Bhopal',
  reportSummary: 'Sample eye consultation report',
  eligibleSchemes: [
    { name: 'Ayushman Bharat PM-JAY', reason: 'Demo household match' },
    { name: 'MP State Assistance', reason: 'Sample residence match' },
  ],
}
/** @typedef {Object} CostEstimate
 * @property {string} estimateId
 * @property {string} caseId
 * @property {string} procedureId
 * @property {string} facilityId
 * @property {number} low
 * @property {number} high
 * @property {'high'|'medium'|'low'} confidence
 * @property {Array<{label:string,low:number,high:number,source:string}>} lineItems
 * @property {Array<{label:string,low:number,high:number}>} additionalExpenses
 * @property {'Indicative estimate'} label
 */
/** @type {CostEstimate} */
export const exampleCostEstimate = {
  estimateId: 'E101',
  caseId: 'C101',
  procedureId: 'P1',
  facilityId: 'F1',
  low: 15000,
  high: 19000,
  confidence: 'medium',
  lineItems: [
    { label: 'Surgeon & theatre', low: 9000, high: 11000, source: 'Demo rate card' },
    { label: 'Lens', low: 5000, high: 6500, source: 'Sample package' },
    { label: 'Day care', low: 1000, high: 1500, source: 'Demo rate card' },
  ],
  additionalExpenses: [
    { label: 'Pre-operative tests', low: 400, high: 600 },
    { label: 'Follow-up visit', low: 300, high: 500 },
  ],
  label: 'Indicative estimate',
}
/** @typedef {Object} Slot
 * @property {string} slotId
 * @property {string} facilityId
 * @property {string} procedureId
 * @property {string} date
 * @property {number} packagePrice
 * @property {string[]} inclusions
 * @property {string[]} exclusions
 * @property {'open'|'booked'} status
 */
/** @type {Slot} */
export const exampleSlot = {
  slotId: 'S101',
  facilityId: 'F1',
  procedureId: 'P1',
  date: '2027-03-12',
  packagePrice: 14500,
  inclusions: ['Lens', 'Surgery', 'Day care'],
  exclusions: ['Pre-operative tests', 'Medicines'],
  status: 'open',
}
/** @typedef {Object} Booking
 * @property {string} bookingId
 * @property {string} caseId
 * @property {string} slotId
 * @property {number} lockedPrice
 * @property {string} status
 */
/** @type {Booking} */
export const exampleBooking = {
  bookingId: 'B101',
  caseId: 'C101',
  slotId: 'S101',
  lockedPrice: 14500,
  status: 'Confirmed',
}
