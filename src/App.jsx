import { useState } from 'react'
import CompanyList from './components/CompanyList.jsx'
import EmptyState from './components/EmptyState.jsx'
import FilterPanel from './components/FilterPanel.jsx'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import SearchBar from './components/SearchBar.jsx'
import { useCompanySearch } from './hooks/useCompanySearch.js'

const PAGE_SIZE = 12

export default function App() {
  const [query, setQuery] = useState('')
  const [selectedState, setSelectedState] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [page, setPage] = useState(1)

  const { totalRecords, states, statuses, error, results } = useCompanySearch(
    query,
    selectedState,
    selectedStatus,
  )

  const hasQuery = query.trim().length > 0
  const hasFilters = Boolean(selectedState || selectedStatus)
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageResults = results.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const handleQueryChange = (nextQuery) => {
    setQuery(nextQuery)
    setPage(1)
  }

  const handleStateChange = (nextState) => {
    setSelectedState(nextState)
    setPage(1)
  }

  const handleStatusChange = (nextStatus) => {
    setSelectedStatus(nextStatus)
    setPage(1)
  }

  const handleClearFilters = () => {
    setSelectedState('')
    setSelectedStatus('')
    setPage(1)
  }

  const handleReset = () => {
    setQuery('')
    setSelectedState('')
    setSelectedStatus('')
    setPage(1)
  }

  const handlePageChange = (nextPage) => {
    const clamped = Math.max(1, Math.min(nextPage, totalPages))
    setPage(clamped)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div id="top" className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to search
      </a>

      <Header totalRecords={totalRecords} onBrandClick={handleReset} />

      <main id="main-content" className="main-content">
        <div className="container">
          <section className="hero">
            <h1 className="hero-title">Search Indian companies effortlessly</h1>
            <p className="hero-subtitle">
              Look up companies by registered name, previous name, spelling variation, or
              registration number — and combine filters for state and company status.
            </p>
          </section>

          <div className="search-workspace">
            <SearchBar
              value={query}
              onChange={handleQueryChange}
              onClear={() => handleQueryChange('')}
              onSelectExample={handleQueryChange}
              disabled={Boolean(error)}
            />

            <FilterPanel
              states={states}
              statuses={statuses}
              selectedState={selectedState}
              selectedStatus={selectedStatus}
              onStateChange={handleStateChange}
              onStatusChange={handleStatusChange}
              onClearFilters={handleClearFilters}
              onReset={handleReset}
              hasAnyFilterOrQuery={hasQuery || hasFilters}
              disabled={Boolean(error)}
            />
          </div>

          {error ? (
            <EmptyState variant="error" errorMessage={error} />
          ) : !hasQuery && !hasFilters ? (
            <EmptyState variant="initial" onSelectExample={handleQueryChange} />
          ) : results.length === 0 ? (
            <EmptyState
              variant="no-results"
              query={query}
              hasFilters={hasFilters}
              onClearFilters={handleClearFilters}
              onClearAll={handleReset}
            />
          ) : (
            <CompanyList
              results={pageResults}
              totalMatches={results.length}
              page={safePage}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
              hasQuery={hasQuery}
              hasFilters={hasFilters}
              query={query}
            />
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
