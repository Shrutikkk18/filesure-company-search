import CompanyCard from './CompanyCard.jsx'
import { InfoIcon } from './Icons.jsx'

export default function CompanyList({
  results = [],
  totalMatches = 0,
  page = 1,
  pageSize = 12,
  onPageChange,
  hasQuery = false,
  hasFilters = false,
  query = '',
}) {
  const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize))
  const startIndex = (page - 1) * pageSize + 1
  const endIndex = Math.min(totalMatches, page * pageSize)

  // Detect duplicate registered names within the current visible page so users
  // immediately notice when they need to rely on company_number, state, and status.
  const nameCounts = new Map()
  for (const item of results) {
    const key = item.company.name.toLowerCase()
    nameCounts.set(key, (nameCounts.get(key) || 0) + 1)
  }
  const hasDuplicateNamesOnPage = Array.from(nameCounts.values()).some(
    (count) => count > 1,
  )

  const trimmedQuery =
    query.trim().length > 60 ? `${query.trim().slice(0, 60)}…` : query.trim()

  return (
    <section className="results-section" aria-label="Search results">
      <div className="results-toolbar">
        <p className="results-count" role="status" aria-live="polite">
          Showing <strong className="tabular">{totalMatches}</strong>{' '}
          {totalMatches === 1 ? 'company' : 'companies'}
          {hasQuery && trimmedQuery && (
            <>
              {' '}
              for <span className="results-query">“{trimmedQuery}”</span>
            </>
          )}
          {hasFilters && <span className="results-filtered-note"> (filtered)</span>}
        </p>

        {totalPages > 1 && (
          <p className="results-range tabular">
            {startIndex}–{endIndex} of {totalMatches}
          </p>
        )}
      </div>

      {hasDuplicateNamesOnPage && (
        <div className="duplicate-notice" role="note">
          <InfoIcon size={16} />
          <p>
            Some companies in these results share identical registered names. Use the{' '}
            <strong>registration number</strong>, <strong>state</strong>,{' '}
            <strong>incorporation date</strong>, and <strong>status</strong> to tell them
            apart.
          </p>
        </div>
      )}

      <div className="results-list">
        {results.map(({ company, matchType }) => (
          <CompanyCard
            key={company.company_number}
            company={company}
            matchType={matchType}
            isDuplicateName={(nameCounts.get(company.name.toLowerCase()) || 0) > 1}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="pagination" aria-label="Results pagination">
          <button
            type="button"
            className="page-btn"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
          >
            Previous
          </button>

          <span className="page-indicator tabular">
            Page <strong>{page}</strong> of {totalPages}
          </span>

          <button
            type="button"
            className="page-btn"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  )
}
