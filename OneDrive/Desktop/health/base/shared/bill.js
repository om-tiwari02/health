// OCR stays in the browser. Only a reviewed total and duplicate count leave the device.
export function billTotal(text) {
  const rows = [
    ...text.matchAll(
      /(?:grand total|amount due|total payable|net payable|कुल राशि|\btotal)\s*[:=]?\s*(?:₹|INR|Rs\.?)?\s*([\d,]+(?:\.\d+)?)/gi,
    ),
  ]
  const result = rows.filter((x) => !/^total\b/i.test(x[0])).at(-1) || rows.at(-1)
  return result ? result[1].replaceAll(',', '') : ''
}
export function duplicates(text) {
  const seen = new Map(),
    matches = []
  for (const [i, line] of text.split('\n').entries()) {
    const value = line.trim().toLowerCase().replace(/\s+/g, ' ')
    if (!/\p{Letter}/u.test(value) || !/[0-9]$/.test(value) || /total|balance|कुल/.test(value))
      continue
    if (seen.has(value)) matches.push([seen.get(value), i + 1])
    else seen.set(value, i + 1)
  }
  return matches
}
