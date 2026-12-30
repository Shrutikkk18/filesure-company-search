# FileSure Company Search

A fast, client-side web application for searching Indian companies from FileSure's 600-record fictional CSV dataset — even with partial names, spelling mistakes, former company names, duplicate names, or registration numbers.

> **Dataset Disclaimer:** This application uses a **600-record fictional dataset** (`src/data/companies.csv`) provided by FileSure for a take-home technical assignment. It is **not** connected to any live government or MCA database.

---

## Features

- **Intelligent Search** across `name`, `old_name`, and `company_number` (CIN):
  - Exact, prefix, and partial registration number matching (strict alphanumeric matching, no noisy fuzzy hits).
  - Exact current-name and previous-name matching, handling `Pvt Ltd` ↔ `Private Limited` and punctuation like `(India)`.
  - Typo-tolerant fuzzy search via **Fuse.js** with dual indices (`name` vs. `old_name`), field-norm disabled (`ignoreFieldNorm: true`), adaptive thresholds (`0.25` normal / `0.18` for ≤ 4 chars), and a relative-gap cutoff (`bestScore + 0.12`).
- **9-Tier Relevance Ranking:** Exact CIN → prefix CIN → partial CIN → exact current name → exact old name → strong current name → strong old name → fuzzy current name → fuzzy old name.
- **Duplicate Name Disambiguation:** Uses `company_number` as the unique key everywhere. Displays a `Shared name — verify CIN` badge and verification banner whenever multiple records share an identical registered name.
- **Combined State & Status Filters:** Options are derived dynamically from `companies.csv` (10 states, 4 statuses: `Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`). Combines cleanly with the active search query using AND logic.
- **Independent Reset Controls:** `Clear filters` resets only State and Status while preserving the search query; `Reset` / clicking the brand logo resets everything.
- **Accessible & Responsive UI:** Icon + color + text status badges, copy-to-clipboard CIN button, `aria-live="polite"` result counts, keyboard focus rings, skip link, Indian INR formatting (`₹1,42,00,000` + `₹1.42 Cr`), timezone-safe dates, pagination (12 per page), long-query warning (`> 120` chars), and full empty/error states.

---

## Dataset Summary (`src/data/companies.csv`)

- **Total records:** 600 (7 columns, zero complete duplicates, zero missing values except `old_name`)
- **Unique `company_number`:** 600 (`ADDDDDAADDDDAAADDDDDD`)
- **Unique current names:** 424 (132 distinct names occur more than once, up to 5 times)
- **Previous names (`old_name`):** 90 populated (86 distinct; 4 repeated across 2 records each; 29 collide with another company's current `name`; 35 use `Pvt`/`Ltd`)
- **States (10):** Delhi (70), Uttar Pradesh (70), Gujarat (67), Rajasthan (65), Karnataka (62), Maharashtra (60), West Bengal (57), Kerala (52), Tamil Nadu (52), Telangana (45)
- **Statuses (4):** Active (339), Amalgamated (91), Strike Off (85), Under Liquidation (85)
- **Incorporation dates:** `1985-01-05` to `2024-12-17`
- **Paid-up capital:** ₹2,00,000 to ₹4,99,00,000
- **Note:** This sample CSV contains 506 *Private Limited* and 94 *Limited* companies — zero LLPs and zero *Technology* records.

---

## Tech Stack

- **React 19** + **JavaScript (JSX)**
- **Vite 8** (dev server, HMR, static build, `?raw` CSV bundling)
- **Fuse.js 7** (fuzzy search)
- **PapaParse 5** (RFC-4180 CSV parsing)
- **Plain CSS3** (custom properties, responsive layout)
- **oxlint** (linting) + **Node built-in test runner** (`node:test`)

No backend server, database, Redux, TypeScript, or paid APIs are needed for this static 600-record dataset.

---

## Project Structure

```text
filesure-company-search/
├── ai-chats/                   # Unedited Markdown AI conversation exports
├── public/favicon.svg          # App icon
├── src/
│   ├── components/
│   │   ├── CompanyCard.jsx     # Card UI, copy CIN, old-name row, status badge
│   │   ├── CompanyList.jsx     # Result count, duplicate notice, pagination
│   │   ├── EmptyState.jsx      # Initial guide, no-results, loading & error states
│   │   ├── FilterPanel.jsx     # Dynamic State select, Status chips, active tags
│   │   ├── Footer.jsx          # Fictional-dataset disclaimer
│   │   ├── Header.jsx          # Brand bar & loaded record count
│   │   ├── Icons.jsx           # Lightweight inline SVG icons
│   │   └── SearchBar.jsx       # Search input, clear button, example chips
│   ├── data/companies.csv      # Original untouched 600-record dataset
│   ├── hooks/
│   │   └── useCompanySearch.js # Bundled CSV load, memoized search & AND filtering
│   ├── utils/
│   │   ├── csvParser.js        # Pure JS PapaParse loader & filter-option extractor
│   │   ├── formatters.js       # INR lakh/crore, timezone-safe dates, badge metadata
│   │   └── searchUtils.js      # Normalization, dual Fuse indices & 9-tier ranking
│   ├── App.jsx                 # Layout & state orchestration
│   ├── index.css               # Design tokens & responsive styles
│   └── main.jsx                # React mount
└── tests/qa.test.mjs           # 17 automated QA tests (dataset, search, filters, perf)
```

---

## Local Setup & Commands

```bash
npm install
npm run dev      # Start local dev server (http://localhost:5173)
npm test         # Run 17 automated QA tests against the real 600 CSV records
npm run lint     # Run oxlint across all source and test files
npm run build    # Build production bundle into dist/
npm run preview  # Preview the production build locally
```

---

## Key Technical Fix During Testing

Initial testing against the real CSV caught a **Fuse.js field-length normalization issue**: 4–5 word company names were penalized, causing `"Chandka Textils"` and `"Chemcials"` to return `0` matches and `"Chandka"` to miss 17 of 20 `Chandika` companies. Enabling `ignoreFieldNorm: true`, using an adaptive threshold (`0.25` normal / `0.18` for ≤ 4 chars), and adding a relative-gap cutoff (`bestScore + 0.12`) restored full typo recall while keeping unrelated queries (`microsoft`, `google`, `reliance`, `tata`, `infosys`) at `0` matches.

Browser QA also caught and resolved a CSS specificity bug on hovered active status chips, a duplicate `<select>` chevron, cramped mobile filter columns on `390px` viewports, and an orphan arrow wrap on desktop.

---

## Deployment

This is a static Vite SPA and deploys with zero extra configuration on **Vercel** or **Netlify**:
- **Build command:** `npm run build`
- **Output directory:** `dist`
