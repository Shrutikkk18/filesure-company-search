import { useId } from 'react'
import { CloseIcon, FilterIcon } from './Icons.jsx'

export default function FilterPanel({
  states = [],
  statuses = [],
  selectedState,
  selectedStatus,
  onStateChange,
  onStatusChange,
  onClearFilters,
  onReset,
  hasAnyFilterOrQuery = false,
  disabled = false,
}) {
  const stateSelectId = useId()
  const hasFilters = Boolean(selectedState || selectedStatus)
  const statesReady = states.length > 0

  return (
    <section className="filter-panel" aria-label="Filter results">
      <div className="filter-row">
        <div className="filter-heading">
          <FilterIcon size={15} />
          <span>Filters</span>
        </div>

        <div className="filter-controls">
          <div className="select-wrapper">
            <label htmlFor={stateSelectId} className="sr-only">
              Filter by state
            </label>
            <select
              id={stateSelectId}
              className="filter-select"
              value={selectedState}
              onChange={(event) => onStateChange(event.target.value)}
              disabled={disabled || !statesReady}
            >
              <option value="">
                {statesReady ? 'All states' : 'Loading states…'}
              </option>
              {states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </div>

          <div
            className="status-filter-group"
            role="group"
            aria-label="Filter by company status"
          >
            <button
              type="button"
              className={`status-chip ${selectedStatus === '' ? 'is-active' : ''}`}
              aria-pressed={selectedStatus === ''}
              onClick={() => onStatusChange('')}
              disabled={disabled || statuses.length === 0}
            >
              All statuses
            </button>
            {statuses.map((status) => (
              <button
                key={status}
                type="button"
                className={`status-chip status-chip--${status
                  .toLowerCase()
                  .replace(/\s+/g, '-')} ${selectedStatus === status ? 'is-active' : ''}`}
                aria-pressed={selectedStatus === status}
                onClick={() =>
                  onStatusChange(selectedStatus === status ? '' : status)
                }
                disabled={disabled}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {(hasFilters || hasAnyFilterOrQuery) && (
          <button
            type="button"
            className="reset-btn"
            onClick={hasFilters && onClearFilters ? onClearFilters : onReset}
            disabled={disabled}
          >
            <CloseIcon size={14} />
            <span>{hasFilters ? 'Clear filters' : 'Reset'}</span>
          </button>
        )}
      </div>

      {hasFilters && (
        <div className="active-filters" aria-live="polite">
          <span className="active-filters-label">Active:</span>
          {selectedState && (
            <button
              type="button"
              className="active-filter-tag"
              onClick={() => onStateChange('')}
              aria-label={`Remove state filter ${selectedState}`}
            >
              <span>State: {selectedState}</span>
              <CloseIcon size={12} />
            </button>
          )}
          {selectedStatus && (
            <button
              type="button"
              className="active-filter-tag"
              onClick={() => onStatusChange('')}
              aria-label={`Remove status filter ${selectedStatus}`}
            >
              <span>Status: {selectedStatus}</span>
              <CloseIcon size={12} />
            </button>
          )}
        </div>
      )}
    </section>
  )
}
