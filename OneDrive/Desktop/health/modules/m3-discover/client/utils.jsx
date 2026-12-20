export function moneyM3(n) {
  if (n === null || n === undefined) return 'Not available'
  return '₹' + Number(n).toLocaleString('en-IN')
}
