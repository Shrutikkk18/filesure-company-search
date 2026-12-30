import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  extractFilterOptions,
  parseCompaniesCsv,
  REQUIRED_COLUMNS,
} from '../src/utils/csvParser.js'
import {
  formatDate,
  formatINR,
  formatINRCompact,
  getMatchBadge,
  getStatusMeta,
} from '../src/utils/formatters.js'
import {
  createSearchIndex,
  normalizeCompanyNumber,
  normalizeText,
  searchCompanies,
} from '../src/utils/searchUtils.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const csvPath = path.resolve(__dirname, '../src/data/companies.csv')
const csvRaw = fs.readFileSync(csvPath, 'utf8')
const companies = parseCompaniesCsv(csvRaw)
const { states, statuses } = extractFilterOptions(companies)
const index = createSearchIndex(companies)

const searchAndFilter = (query, state = '', status = '') =>
  searchCompanies(index, query).filter(({ company }) => {
    if (state && company.state !== state) return false
    if (status && company.status !== status) return false
    return true
  })

/* ---------------- Dataset Tests ---------------- */

test('Dataset: loads all 600 records with all 7 required columns', () => {
  assert.equal(companies.length, 600)
  for (const col of REQUIRED_COLUMNS) {
    assert.ok(col in companies[0], `Missing column ${col}`)
  }
})

test('Dataset: unique company_number and duplicate names retained', () => {
  const uniqueNumbers = new Set(companies.map((c) => c.company_number))
  const uniqueNames = new Set(companies.map((c) => c.name))
  assert.equal(uniqueNumbers.size, 600)
  assert.equal(uniqueNames.size, 424)
})

test('Dataset: old_name populated count and missing handling', () => {
  const withOldName = companies.filter((c) => c.old_name !== '')
  const withoutOldName = companies.filter((c) => c.old_name === '')
  assert.equal(withOldName.length, 90)
  assert.equal(withoutOldName.length, 510)
})

test('Dataset: derives 10 states and 4 statuses with exact counts', () => {
  assert.equal(states.length, 10)
  assert.deepEqual(statuses, [
    'Active',
    'Amalgamated',
    'Strike Off',
    'Under Liquidation',
  ])
  assert.equal(searchAndFilter('', '', 'Active').length, 339)
  assert.equal(searchAndFilter('', '', 'Amalgamated').length, 91)
  assert.equal(searchAndFilter('', '', 'Strike Off').length, 85)
  assert.equal(searchAndFilter('', '', 'Under Liquidation').length, 85)
})

test('Dataset parser: throws clear errors on empty or malformed CSV', () => {
  assert.throws(() => parseCompaniesCsv(''), /empty/i)
  assert.throws(() => parseCompaniesCsv('col_a,col_b\n1,2\n'), /missing required columns/i)
})

/* ---------------- Formatter Tests ---------------- */

test('Formatters: INR lakh/crore grouping and compact formatting', () => {
  assert.equal(formatINR(14200000), '₹1,42,00,000')
  assert.equal(formatINR(200000), '₹2,00,000')
  assert.equal(formatINRCompact(14200000), '₹1.42 Cr')
  assert.equal(formatINRCompact(1500000), '₹15 L')
  assert.equal(formatINR('invalid'), '—')
})

test('Formatters: timezone-safe ISO date formatting and metadata helpers', () => {
  assert.equal(formatDate('2023-07-22'), '22 Jul 2023')
  assert.equal(formatDate('1985-01-05'), '05 Jan 1985')
  assert.equal(formatDate(''), '—')
  assert.equal(getStatusMeta('Active').tone, 'active')
  assert.equal(getStatusMeta('Strike Off').icon, 'x-circle')
  assert.equal(getMatchBadge('exact-old-name')?.label, 'Matched previous name')
})

/* ---------------- Normalization & Search Tests ---------------- */

test('Normalization: expands Pvt/Ltd, removes punctuation, preserves CIN', () => {
  assert.equal(
    normalizeText('  Girnar   Infra (India) Pvt. Ltd. '),
    'girnar infra india private limited',
  )
  assert.equal(normalizeCompanyNumber('u63241 up-2023 ptc 100000'), 'U63241UP2023PTC100000')
})

test('Search: exact and partial registration number matches rank first', () => {
  const exact = searchCompanies(index, 'U63241UP2023PTC100000')
  assert.equal(exact.length, 1)
  assert.equal(exact[0].matchType, 'exact-number')

  const spaced = searchCompanies(index, 'u63241 up 2023 ptc 100000')
  assert.equal(spaced.length, 1)
  assert.equal(spaced[0].company.company_number, 'U63241UP2023PTC100000')

  const prefix = searchCompanies(index, 'U63241UP2023')
  assert.equal(prefix.length, 1)
  assert.equal(prefix[0].matchType, 'prefix-number')

  const partial = searchCompanies(index, '176720')
  assert.equal(partial.length, 1)
  assert.equal(partial[0].matchType, 'partial-number')
  assert.equal(partial[0].company.company_number, 'U70567UP2022PTC176720')
})

test('Search: exact name retains all duplicate records', () => {
  const res = searchCompanies(index, 'Chandika Textiles Private Limited')
  assert.equal(res.length, 5)
  const exactHits = res.filter((r) => r.matchType === 'exact-name')
  assert.equal(exactHits.length, 3)
  assert.deepEqual(
    exactHits.map((r) => r.company.company_number).sort(),
    ['U48131KA2018PTC181652', 'U63241UP2023PTC100000', 'U64234WB1998PTC181515'],
  )
})

test('Search: previous names match across Pvt Ltd / Private Limited', () => {
  const shortForm = searchCompanies(index, 'Everline Foods Pvt Ltd')
  const fullForm = searchCompanies(index, 'Everline Foods Private Limited')
  assert.equal(shortForm.length, 1)
  assert.equal(shortForm[0].matchType, 'exact-old-name')
  assert.equal(shortForm[0].company.company_number, 'U91543WB1991PTC100411')
  assert.equal(fullForm.length, 1)
  assert.equal(fullForm[0].company.company_number, 'U91543WB1991PTC100411')
})

test('Search: collision between current name and old_name ranks current first', () => {
  const res = searchCompanies(index, 'Lotusfield Healthcare Pvt Ltd')
  assert.equal(res.length, 3)
  assert.equal(res[0].matchType, 'exact-name')
  assert.equal(res[1].matchType, 'exact-old-name')
  assert.equal(res[2].matchType, 'exact-old-name')
})

test('Search: partial names, punctuation, extra spaces, and case differences', () => {
  assert.equal(searchCompanies(index, 'Chandika').length, 20)
  assert.equal(searchCompanies(index, '  cHaNdIkA   tExTiLe ').length, 5)
  assert.equal(searchCompanies(index, 'Girnar Infra India Limited').length, 1)
  assert.equal(searchCompanies(index, 'Girnar Infra (India) Limited').length, 1)
  assert.equal(searchCompanies(index, 'Bluepeak   Infra').length, 3)
})

test('Search: fuzzy matching handles typos without flooding irrelevant names', () => {
  assert.equal(searchCompanies(index, 'Chandka Textils').length, 5)
  assert.equal(searchCompanies(index, 'Chandka').length, 20)
  assert.equal(searchCompanies(index, 'bluepeak chemcals').length, 2)
  assert.equal(searchCompanies(index, 'vasundhra textils').length, 3)
  assert.equal(searchCompanies(index, 'lotusfeld helthcare').length, 3)

  for (const unrelated of [
    'microsoft',
    'google',
    'reliance',
    'tata',
    'infosys',
    'xyzzzyqwerty',
  ]) {
    assert.equal(
      searchCompanies(index, unrelated).length,
      0,
      `Expected 0 results for unrelated query "${unrelated}"`,
    )
  }
})

/* ---------------- Filter & Combined Tests ---------------- */

test('Filters: state, status, and combined search + state + status', () => {
  assert.equal(searchAndFilter('', 'Tamil Nadu', '').length, 52)
  assert.equal(searchAndFilter('', 'Tamil Nadu', 'Active').length, 35)
  assert.equal(searchAndFilter('Chandika', 'Uttar Pradesh', '').length, 4)
  assert.equal(searchAndFilter('Chandika', '', 'Active').length, 10)

  const exactCombo = searchAndFilter('Chandika', 'Uttar Pradesh', 'Strike Off')
  assert.equal(exactCombo.length, 1)
  assert.equal(exactCombo[0].company.company_number, 'U63241UP2023PTC100000')

  const typoCombo = searchAndFilter('Chandka Textils', 'Karnataka', 'Active')
  assert.equal(typoCombo.length, 1)
  assert.equal(typoCombo[0].company.company_number, 'U48131KA2018PTC181652')

  assert.equal(searchAndFilter('Everline Foods Pvt Ltd', 'Kerala', 'Strike Off').length, 0)
})

/* ---------------- Edge Cases & Performance ---------------- */

test('Edge cases: blank, punctuation-only, and very long queries', () => {
  assert.equal(searchCompanies(index, '').length, 600)
  assert.equal(searchCompanies(index, '    ').length, 600)
  assert.equal(searchCompanies(index, '###!!!@@@').length, 0)
  assert.equal(searchCompanies(index, 'a'.repeat(500)).length, 0)
  assert.equal(searchCompanies(index, 'Chandika '.repeat(25)).length, 20)
})

test('Performance: parsing, indexing, and searching 600 rows is fast', () => {
  const t0 = performance.now()
  const freshCompanies = parseCompaniesCsv(csvRaw)
  const freshIndex = createSearchIndex(freshCompanies)
  const t1 = performance.now()
  searchCompanies(freshIndex, 'Chandka Textils')
  searchCompanies(freshIndex, 'U63241UP2023PTC100000')
  const t2 = performance.now()

  assert.ok(t1 - t0 < 250, `Expected parse+index < 250ms, got ${(t1 - t0).toFixed(1)}ms`)
  assert.ok(t2 - t1 < 100, `Expected searches < 100ms, got ${(t2 - t1).toFixed(1)}ms`)
})
