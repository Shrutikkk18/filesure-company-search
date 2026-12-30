import { DatabaseIcon, InfoIcon, SearchIcon } from './Icons.jsx'

export default function EmptyState({
  variant = 'initial',
  query = '',
  hasFilters = false,
  errorMessage = '',
  onClearFilters,
  onClearAll,
  onSelectExample,
}) {
  if (variant === 'loading') {
    return (
      <div className="empty-state" role="status" aria-live="polite">
        <div className="spinner" aria-hidden="true" />
        <h2 className="empty-title">Loading company records…</h2>
        <p className="empty-description">
          Parsing the 600-record dataset and building the search index.
        </p>
      </div>
    )
  }

  if (variant === 'error') {
    return (
      <div className="empty-state empty-state--error" role="alert">
        <div className="empty-icon empty-icon--error">
          <InfoIcon size={24} />
        </div>
        <h2 className="empty-title">Unable to load dataset</h2>
        <p className="empty-description">
          {errorMessage || 'An unexpected error occurred while reading companies.csv.'}
        </p>
      </div>
    )
  }

  if (variant === 'stage-preview') {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <DatabaseIcon size={24} />
        </div>
        <h2 className="empty-title">UI layout ready — Stage 4 connects the dataset</h2>
        <p className="empty-description">
          The FileSure Company Search interface, accessible status badges, responsive
          cards, and filter bar are in place. Next, we will wire up{' '}
          <code>companies.csv</code> with PapaParse and Fuse.js so all 600 real records
          become searchable.
        </p>
      </div>
    )
  }

  if (variant === 'no-results') {
    const displayQuery =
      query.trim().length > 60 ? `${query.trim().slice(0, 60)}…` : query.trim()

    return (
      <div className="empty-state" role="status" aria-live="polite">
        <div className="empty-icon">
          <SearchIcon size={24} />
        </div>
        <h2 className="empty-title">No companies found</h2>
        <p className="empty-description">
          {hasFilters ? (
            <>
              No companies match{' '}
              {displayQuery ? (
                <>
                  <strong>“{displayQuery}”</strong> with the selected filters.
                </>
              ) : (
                'the selected filter combination.'
              )}
            </>
          ) : (
            <>
              We couldn’t find any company matching{' '}
              <strong>“{displayQuery}”</strong>.
            </>
          )}
        </p>

        <ul className="empty-suggestions">
          <li>Check the spelling or try a shorter search term.</li>
          <li>Search using a previous registered company name.</li>
          <li>Search using the 21-character registration number (CIN).</li>
          {hasFilters && <li>Clear or broaden your State and Status filters.</li>}
        </ul>

        <div className="empty-actions">
          {hasFilters && onClearFilters && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClearFilters}
            >
              Clear filters
            </button>
          )}
          {onClearAll && (
            <button type="button" className="btn btn-primary" onClick={onClearAll}>
              Reset search
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="empty-state">
      <div className="empty-icon">
        <SearchIcon size={24} />
      </div>
      <h2 className="empty-title">Start searching Indian companies</h2>
      <p className="empty-description">
        Enter a registered name, partial name, spelling mistake, former name, or
        registration number above — or filter directly by state and status.
      </p>

      <div className="empty-tips-grid">
        <div className="tip-card">
          <h3>Name & typos</h3>
          <p>Fuzzy matching handles minor spelling mistakes and incomplete names.</p>
          {onSelectExample && (
            <button
              type="button"
              className="tip-link"
              onClick={() => onSelectExample('Chandka Textils')}
            >
              Try “Chandka Textils” →
            </button>
          )}
        </div>

        <div className="tip-card">
          <h3>Previous names</h3>
          <p>Find companies by their former registered name, including “Pvt Ltd”.</p>
          {onSelectExample && (
            <button
              type="button"
              className="tip-link"
              onClick={() => onSelectExample('Everline Foods Pvt Ltd')}
            >
              Try “Everline Foods Pvt Ltd” →
            </button>
          )}
        </div>

        <div className="tip-card">
          <h3>Registration no.</h3>
          <p>Exact or partial registration numbers always rank at the top.</p>
          {onSelectExample && (
            <button
              type="button"
              className="tip-link"
              onClick={() => onSelectExample('U63241UP2023PTC100000')}
              title="U63241UP2023PTC100000"
              aria-label="Try example registration number U63241UP2023PTC100000"
            >
              Try sample CIN →
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
