import facilities from './facilities.json' with { type: 'json' }
export const responses = {
  list: () => facilities,
  detail: (input) => facilities.find((f) => f.facilityId === input.id) || facilities[0],
  compare: (input) =>
    facilities.filter((f) => (input.facilityIds || ['F1', 'F2']).includes(f.facilityId)),
  rank: () => facilities.slice(0, 3),
}
