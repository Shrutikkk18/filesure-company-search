/**
 * Formatting and display-metadata helpers.
 * Keeping formatting logic out of UI components makes it easy to reuse and unit-test.
 */

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

/**
 * Formats a numeric INR value using Indian lakh/crore grouping.
 * Example: 14200000 -> "₹1,42,00,000"
 */
export function formatINR(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '—'
  return inrFormatter.format(num)
}

/**
 * Formats an integer INR value into a compact readable summary for quick scanning.
 * Example: 14200000 -> "₹1.42 Cr", 1500000 -> "₹15 L"
 */
export function formatINRCompact(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '—'
  if (num >= 10000000) {
    const cr = num / 10000000
    return `₹${Number(cr.toFixed(2))} Cr`
  }
  if (num >= 100000) {
    const lakhs = num / 100000
    return `₹${Number(lakhs.toFixed(2))} L`
  }
  return formatINR(num)
}

/**
 * Parses an ISO YYYY-MM-DD string safely (avoiding timezone shift) and formats it.
 * Example: "2023-07-22" -> "22 Jul 2023"
 */
export function formatDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return '—'
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return isoDate
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = new Date(year, month, day)
  if (Number.isNaN(date.getTime())) return isoDate
  return dateFormatter.format(date)
}

/**
 * Maps each dataset status to accessible visual metadata.
 * Colors are always paired with distinct icon keys and explicit text labels.
 */
export function getStatusMeta(status) {
  switch (status) {
    case 'Active':
      return {
        label: 'Active',
        tone: 'active',
        icon: 'check-circle',
      }
    case 'Amalgamated':
      return {
        label: 'Amalgamated',
        tone: 'amalgamated',
        icon: 'merge',
      }
    case 'Strike Off':
      return {
        label: 'Strike Off',
        tone: 'strike-off',
        icon: 'x-circle',
      }
    case 'Under Liquidation':
      return {
        label: 'Under Liquidation',
        tone: 'liquidation',
        icon: 'alert-circle',
      }
    default:
      return {
        label: status || 'Unknown',
        tone: 'neutral',
        icon: 'info',
      }
  }
}

/**
 * Human-readable badge explaining why a result matched the user's query.
 */
export function getMatchBadge(matchType) {
  switch (matchType) {
    case 'exact-number':
      return { label: 'Exact registration no.', tone: 'number' }
    case 'prefix-number':
    case 'partial-number':
      return { label: 'Registration no. match', tone: 'number' }
    case 'exact-name':
      return { label: 'Exact name match', tone: 'exact' }
    case 'exact-old-name':
      return { label: 'Matched previous name', tone: 'old-name' }
    case 'strong-name':
      return { label: 'Name match', tone: 'strong' }
    case 'strong-old-name':
      return { label: 'Previous name match', tone: 'old-name' }
    case 'fuzzy-old-name':
      return { label: 'Similar previous name', tone: 'old-name' }
    case 'fuzzy-name':
      return { label: 'Similar name', tone: 'fuzzy' }
    default:
      return null
  }
}
