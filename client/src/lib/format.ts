const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')

// Questions do not say they hold money, so they are listed here.
const USD_KEYS = new Set(['household_income'])

const usd = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount)

/** "1950-04-02" as "2 Apr 1950". Reads the text, so no time zone can shift it. */
function date(text: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  const month = match && MONTHS[Number(match[2]) - 1]
  return month ? `${Number(match[3])} ${month} ${match[1]}` : text
}

/** An answer as shown to people. Anything unexpected is shown as it is. */
export function formatAnswer(
  { key, type }: { key: string; type: string },
  value: string | number | string[],
): string {
  if (Array.isArray(value)) return value.join(', ')
  const text = String(value).trim()
  if (type === 'date') return date(text)
  if (USD_KEYS.has(key) && text !== '' && Number.isFinite(Number(text))) {
    return usd(Number(text))
  }
  return text
}
