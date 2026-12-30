import Papa from 'papaparse'

export const REQUIRED_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
]

/**
 * Parses a raw CSV string into validated, normalized company records.
 * Keeps every record—including companies with duplicate current names—and
 * treats company_number as the unique identifier.
 *
 * Pure JS (no Vite-specific imports) so it is directly unit-testable in Node.
 */
export function parseCompaniesCsv(csvText) {
  if (typeof csvText !== 'string' || !csvText.trim()) {
    throw new Error('The CSV dataset is empty or could not be read.')
  }

  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
  })

  if (parsed.errors && parsed.errors.length > 0) {
    const firstError = parsed.errors[0]
    throw new Error(
      `CSV parsing failed (row ${firstError.row ?? 'unknown'}): ${firstError.message}`,
    )
  }

  const fields = parsed.meta?.fields || []
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !fields.includes(col))
  if (missingColumns.length > 0) {
    throw new Error(`CSV is missing required columns: ${missingColumns.join(', ')}`)
  }

  return parsed.data.map((row, index) => {
    const companyNumber = String(row.company_number ?? '').trim().toUpperCase()
    const name = String(row.name ?? '').trim()
    const oldName = String(row.old_name ?? '').trim()
    const state = String(row.state ?? '').trim()
    const incorporated = String(row.incorporated ?? '').trim()
    const status = String(row.status ?? '').trim()
    const paidUpCapital = Number(row.paid_up_capital_inr)

    if (!companyNumber || !name) {
      throw new Error(
        `CSV row ${index + 2} is missing required company_number or name.`,
      )
    }

    return {
      company_number: companyNumber,
      name,
      old_name: oldName,
      state,
      incorporated,
      status,
      paid_up_capital_inr: Number.isFinite(paidUpCapital) ? paidUpCapital : 0,
    }
  })
}

/**
 * Derives sorted unique state and status filter options directly from the CSV
 * so filter menus can never drift out of sync with the actual dataset.
 */
export function extractFilterOptions(companies) {
  const stateSet = new Set()
  const statusSet = new Set()

  for (const company of companies) {
    if (company.state) stateSet.add(company.state)
    if (company.status) statusSet.add(company.status)
  }

  return {
    states: Array.from(stateSet).sort((a, b) => a.localeCompare(b)),
    statuses: Array.from(statusSet).sort((a, b) => a.localeCompare(b)),
  }
}
