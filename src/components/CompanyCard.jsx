import { useState } from 'react'
import {
  formatDate,
  formatINR,
  formatINRCompact,
  getMatchBadge,
  getStatusMeta,
} from '../utils/formatters.js'
import {
  CalendarIcon,
  CheckIcon,
  CopyIcon,
  CurrencyIcon,
  HistoryIcon,
  MapPinIcon,
  StatusIcon,
} from './Icons.jsx'

export default function CompanyCard({
  company,
  matchType = null,
  isDuplicateName = false,
}) {
  const [copied, setCopied] = useState(false)
  const statusMeta = getStatusMeta(company.status)
  const matchBadge = getMatchBadge(matchType)
  const hasOldName = Boolean(company.old_name && company.old_name.trim())
  const matchedViaOldName =
    matchType === 'exact-old-name' ||
    matchType === 'strong-old-name' ||
    matchType === 'fuzzy-old-name'

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(company.company_number)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard API can be unavailable in restricted contexts; fail silently.
      setCopied(false)
    }
  }

  return (
    <article
      className={`company-card ${matchedViaOldName ? 'is-old-name-match' : ''}`}
      data-company-number={company.company_number}
    >
      <div className="card-header">
        <div className="card-title-block">
          <div className="card-eyebrow">
            {matchBadge && (
              <span className={`match-badge match-badge--${matchBadge.tone}`}>
                {matchBadge.label}
              </span>
            )}
            {isDuplicateName && (
              <span
                className="duplicate-badge"
                title="Multiple distinct companies share this exact registered name"
              >
                Shared name — verify CIN
              </span>
            )}
          </div>

          <h3 className="company-name">{company.name}</h3>

          <div className="reg-number-row">
            <span className="reg-label">Reg. No.</span>
            <code className="reg-number">{company.company_number}</code>
            <button
              type="button"
              className={`copy-btn ${copied ? 'is-copied' : ''}`}
              onClick={handleCopyNumber}
              aria-label={`Copy registration number ${company.company_number}`}
              title={copied ? 'Copied!' : 'Copy registration number'}
            >
              {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="card-status-block">
          <span className={`status-badge status-badge--${statusMeta.tone}`}>
            <StatusIcon name={statusMeta.icon} size={13} />
            <span>{statusMeta.label}</span>
          </span>
        </div>
      </div>

      {hasOldName && (
        <div className={`old-name-row ${matchedViaOldName ? 'is-highlighted' : ''}`}>
          <HistoryIcon size={14} className="old-name-icon" />
          <span className="old-name-label">Formerly known as:</span>
          <span className="old-name-value">{company.old_name}</span>
        </div>
      )}

      <dl className="card-meta-grid">
        <div className="meta-item">
          <dt className="meta-label">
            <MapPinIcon size={14} />
            <span>State</span>
          </dt>
          <dd className="meta-value">{company.state}</dd>
        </div>

        <div className="meta-item">
          <dt className="meta-label">
            <CalendarIcon size={14} />
            <span>Incorporated</span>
          </dt>
          <dd className="meta-value tabular">{formatDate(company.incorporated)}</dd>
        </div>

        <div className="meta-item">
          <dt className="meta-label">
            <CurrencyIcon size={14} />
            <span>Paid-up capital</span>
          </dt>
          <dd className="meta-value tabular">
            <span>{formatINR(company.paid_up_capital_inr)}</span>
            <span className="meta-subvalue">
              {formatINRCompact(company.paid_up_capital_inr)}
            </span>
          </dd>
        </div>
      </dl>
    </article>
  )
}
