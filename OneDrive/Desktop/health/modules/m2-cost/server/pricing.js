// Conditional empirical quantiles. A separate intercept for each
// city group / category / procedure / room minimizes absolute quantile loss.
// These are simulated tariffs for testing, never clinical or claims data.
const sampleRates = {
  P1: 19000,
  P2: 1600,
  P3: 5400,
  P4: 5500,
  P5: 3400,
  P6: 600,
  P7: 27500,
  P8: 62000,
  P9: 1200,
  P10: 700,
}
export const category = { Charity: 1, Government: 0.68, Private: 1.45 }
export const room = { General: 1, 'Semi-private': 1.12, Private: 1.28 }
const observations = {
  Charity: [0.71, 0.79, 0.8, 0.86, 0.88, 0.92, 0.94, 0.99, 1, 1.09, 1.13],
  Government: [0.64, 0.72, 0.77, 0.8, 0.83, 0.88, 0.91, 0.95, 1, 1.12, 1.16],
  Private: [0.6, 0.68, 0.76, 0.86, 0.9, 0.94, 1, 1.06, 1.15, 1.23, 1.38],
}
const quantile = (sorted, q) => sorted[Math.ceil(sorted.length * q) - 1]
export function predict({ city, hospital, ward, procedureId, rate }) {
  const local = ['bhopal', 'भोपाल'].includes(city.toLowerCase())
  const anchor = (rate || sampleRates[procedureId] * category[hospital]) * room[ward]
  const data = observations[hospital].map((x) => Math.round(anchor * x))
  const low = quantile(data, local ? 0.2 : 0.1)
  const high = quantile(data, local ? 0.8 : 0.9)
  const confidence =
    local && rate && data.length >= 10 && (high - low) / high <= 0.3 ? 'medium' : 'low'
  return {
    low,
    high,
    confidence,
    source:
      'synthetic sample · ' + (local ? 'P20–P80' : 'Bhopal proxy P10–P90') + ' · n=' + data.length,
  }
}
