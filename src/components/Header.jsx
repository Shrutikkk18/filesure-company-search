import { BrandMark } from './Icons.jsx'

export default function Header({ totalRecords = 0, onBrandClick }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          href="#top"
          className="brand"
          onClick={(event) => {
            if (onBrandClick) {
              event.preventDefault()
              onBrandClick()
            }
          }}
        >
          <BrandMark className="brand-mark" />
          <div className="brand-text">
            <span className="brand-name">FileSure</span>
            <span className="brand-sub">Company Search</span>
          </div>
        </a>

        <div className="header-meta">
          <span className="dataset-pill">
            {totalRecords > 0
              ? `${totalRecords.toLocaleString('en-IN')} records loaded`
              : 'Fictional demo dataset'}
          </span>
        </div>
      </div>
    </header>
  )
}
