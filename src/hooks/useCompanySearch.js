import { useMemo } from 'react'
import companiesCsvRaw from '../data/companies.csv?raw'
import { extractFilterOptions, parseCompaniesCsv } from '../utils/csvParser.js'
import { createSearchIndex, searchCompanies } from '../utils/searchUtils.js'

/**
 * Encapsulates dataset loading, search indexing, query execution, and combined
 * state/status filtering. Importing the CSV with Vite's ?raw suffix bundles it
 * reliably with zero runtime fetch/CORS risk, while keeping csvParser.js pure.
 */
export function useCompanySearch(query, selectedState = '', selectedStatus = '') {
  const dataset = useMemo(() => {
    try {
      const companies = parseCompaniesCsv(companiesCsvRaw)
      const index = createSearchIndex(companies)
      const { states, statuses } = extractFilterOptions(companies)
      return {
        companies,
        index,
        states,
        statuses,
        error: null,
      }
    } catch (error) {
      return {
        companies: [],
        index: null,
        states: [],
        statuses: [],
        error: error instanceof Error ? error.message : 'Failed to load companies.csv.',
      }
    }
  }, [])

  const searchResults = useMemo(() => {
    if (!dataset.index) return []
    return searchCompanies(dataset.index, query)
  }, [dataset.index, query])

  const filteredResults = useMemo(() => {
    if (!selectedState && !selectedStatus) return searchResults
    return searchResults.filter(({ company }) => {
      if (selectedState && company.state !== selectedState) return false
      if (selectedStatus && company.status !== selectedStatus) return false
      return true
    })
  }, [searchResults, selectedState, selectedStatus])

  return {
    totalRecords: dataset.companies.length,
    states: dataset.states,
    statuses: dataset.statuses,
    error: dataset.error,
    results: filteredResults,
  }
}
