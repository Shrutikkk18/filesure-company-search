import { useId, useRef } from 'react'
import { CloseIcon, SearchIcon } from './Icons.jsx'

const LONG_QUERY_WARNING_LENGTH = 120

const EXAMPLE_QUERIES = [
  { label: 'Chandika', description: 'Partial & duplicate names' },
  { label: 'Chandka Textils', description: 'Typo tolerance' },
  { label: 'Lotusfield Healthcare Pvt Ltd', description: 'Current vs. old name ranking' },
  { label: 'Everline Foods Pvt Ltd', description: 'Previous name match' },
  { label: 'U63241UP2023PTC100000', description: 'Registration no.' },
  { label: 'Girnar Infra India', description: 'Punctuation handling' },
]

export default function SearchBar({
  value,
  onChange,
  onClear,
  onSelectExample,
  disabled = false,
}) {
  const inputId = useId()
  const hintId = useId()
  const inputRef = useRef(null)
  const isLongQuery = value.length > LONG_QUERY_WARNING_LENGTH

  const handleClear = () => {
    onClear()
    inputRef.current?.focus()
  }

  return (
    <section className="search-section" aria-label="Company search">
      <div className="search-field-wrapper">
        <label htmlFor={inputId} className="sr-only">
          Search by company name, previous name, or registration number
        </label>
        <SearchIcon size={20} className="search-icon" />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          role="searchbox"
          className="search-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Search by company name, old name, typo, or registration number…"
          autoComplete="off"
          spellCheck="false"
          aria-describedby={hintId}
          disabled={disabled}
        />
        {value && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={handleClear}
            aria-label="Clear search query"
          >
            <CloseIcon size={16} />
          </button>
        )}
      </div>

      {isLongQuery && (
        <p className="search-warning" role="alert">
          Your search query is very long ({value.length} characters). Try a shorter company
          name, former name, or 21-character registration number for sharper results.
        </p>
      )}

      <div id={hintId} className="search-examples">
        <span className="examples-label">Try:</span>
        <div className="example-chips">
          {EXAMPLE_QUERIES.map((example) => (
            <button
              key={example.label}
              type="button"
              className="example-chip"
              onClick={() => onSelectExample(example.label)}
              title={example.description}
              disabled={disabled}
            >
              {example.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
