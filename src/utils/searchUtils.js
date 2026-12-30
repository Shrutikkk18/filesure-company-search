import Fuse from 'fuse.js'

/**
 * Ranking tier priority (lower number = higher relevance).
 * Matches the specification:
 *   1. Exact company registration number
 *   2. Prefix / partial registration number
 *   3. Exact current company name
 *   4. Exact previous company name
 *   5. Strong current-name match (substring or all tokens present)
 *   6. Strong previous-name match (substring or all tokens present)
 *   7. Fuzzy current-name match (Fuse.js)
 *   8. Fuzzy previous-name match (Fuse.js)
 */
const TIER = {
  EXACT_NUMBER: 1,
  PREFIX_NUMBER: 2,
  PARTIAL_NUMBER: 3,
  EXACT_NAME: 4,
  EXACT_OLD_NAME: 5,
  STRONG_NAME: 6,
  STRONG_OLD_NAME: 7,
  FUZZY_NAME: 8,
  FUZZY_OLD_NAME: 9,
}

const MAX_FUZZY_QUERY_LENGTH = 80
const FUSE_BASE_THRESHOLD = 0.25
const FUSE_SHORT_QUERY_THRESHOLD = 0.18
const FUSE_RELATIVE_GAP = 0.12

/**
 * Normalizes a company name or search query for text matching:
 * - lowercases
 * - replaces punctuation (such as parentheses in "(India)") with spaces
 * - expands common corporate suffix abbreviations (pvt -> private, ltd -> limited)
 * - collapses multiple consecutive spaces and trims
 */
export function normalizeText(value) {
  if (!value || typeof value !== 'string') return ''
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bpvt\b/g, 'private')
    .replace(/\bltd\b/g, 'limited')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Normalizes a registration number (CIN) by keeping alphanumeric characters only
 * and uppercasing them. Preserves every meaningful character of company_number.
 */
export function normalizeCompanyNumber(value) {
  if (!value || typeof value !== 'string') return ''
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

/**
 * Builds an in-memory search index from the normalized company records.
 * Pre-computing normalized strings and two separate Fuse indices (one for current
 * name, one for previous name) keeps keystroke search fast and guarantees we know
 * with certainty whether a fuzzy match came from name or old_name.
 */
export function createSearchIndex(companies) {
  const records = companies.map((company) => ({
    company,
    numberNorm: normalizeCompanyNumber(company.company_number),
    nameNorm: normalizeText(company.name),
    oldNameNorm: normalizeText(company.old_name),
  }))

  const oldNameRecords = records.filter((item) => item.oldNameNorm.length > 0)

  const fuseOptions = {
    includeScore: true,
    ignoreLocation: true,
    ignoreFieldNorm: true,
    minMatchCharLength: 2,
    distance: 100,
    findAllMatches: false,
  }

  const nameFuse = new Fuse(records, {
    ...fuseOptions,
    threshold: FUSE_BASE_THRESHOLD,
    keys: ['nameNorm'],
  })

  const oldNameFuse = new Fuse(oldNameRecords, {
    ...fuseOptions,
    threshold: FUSE_BASE_THRESHOLD,
    keys: ['oldNameNorm'],
  })

  return {
    records,
    nameFuse,
    oldNameFuse,
  }
}

/**
 * Returns true if the query appears to target a registration number (CIN)
 * rather than plain words (e.g. contains digits and at least 4 alphanumeric chars).
 */
function looksLikeNumberQuery(compactQuery) {
  return compactQuery.length >= 4 && /\d/.test(compactQuery)
}

/**
 * Checks whether every query token appears inside targetNorm (order-independent).
 */
function containsAllTokens(targetNorm, tokens) {
  if (!targetNorm || tokens.length === 0) return false
  return tokens.every((token) => targetNorm.includes(token))
}

/**
 * Deterministic comparator: tier -> score -> company name -> company_number.
 */
function compareResults(a, b) {
  if (a.tier !== b.tier) return a.tier - b.tier
  if (Math.abs(a.score - b.score) > 0.0001) return a.score - b.score
  const nameDiff = a.company.name.localeCompare(b.company.name)
  if (nameDiff !== 0) return nameDiff
  return a.company.company_number.localeCompare(b.company.company_number)
}

/**
 * Searches the indexed company records using tiered exact, registration-number,
 * previous-name, strong substring/token, and Fuse.js fuzzy matching.
 *
 * Returns an array of `{ company, matchType, tier, score }` objects ordered by
 * relevance. Blank/whitespace-only queries return all records in alphabetical order.
 */
export function searchCompanies(index, rawQuery) {
  if (!index) return []

  const trimmed = typeof rawQuery === 'string' ? rawQuery.trim() : ''
  if (!trimmed) {
    return index.records
      .map((item) => ({
        company: item.company,
        matchType: null,
        tier: 99,
        score: 0,
      }))
      .sort(compareResults)
  }

  const textQuery = normalizeText(trimmed)
  const numberQuery = normalizeCompanyNumber(trimmed)

  // Punctuation-only query (e.g. "###", "!!!") should return no matches safely.
  if (!textQuery && !numberQuery) {
    return []
  }

  const tokens = Array.from(new Set(textQuery.split(' ').filter(Boolean)))
  const isNumberIntent = looksLikeNumberQuery(numberQuery)
  const bestMatches = new Map()

  const recordMatch = (company, matchType, tier, score) => {
    const key = company.company_number
    const existing = bestMatches.get(key)
    if (
      !existing ||
      tier < existing.tier ||
      (tier === existing.tier && score < existing.score)
    ) {
      bestMatches.set(key, { company, matchType, tier, score })
    }
  }

  // Pass 1: Deterministic exact, registration-number, and strong matches.
  for (const record of index.records) {
    const { company, numberNorm, nameNorm, oldNameNorm } = record

    if (numberQuery) {
      if (numberNorm === numberQuery) {
        recordMatch(company, 'exact-number', TIER.EXACT_NUMBER, 0)
        continue
      }
      if (isNumberIntent && numberNorm.startsWith(numberQuery)) {
        recordMatch(company, 'prefix-number', TIER.PREFIX_NUMBER, 0.02)
        continue
      }
      if (isNumberIntent && numberNorm.includes(numberQuery)) {
        recordMatch(company, 'partial-number', TIER.PARTIAL_NUMBER, 0.05)
        continue
      }
    }

    if (textQuery) {
      if (nameNorm === textQuery) {
        recordMatch(company, 'exact-name', TIER.EXACT_NAME, 0)
        continue
      }
      if (oldNameNorm && oldNameNorm === textQuery) {
        recordMatch(company, 'exact-old-name', TIER.EXACT_OLD_NAME, 0)
        continue
      }
      if (nameNorm.includes(textQuery) || containsAllTokens(nameNorm, tokens)) {
        // Favor direct contiguous substring hits over scattered token hits.
        const score = nameNorm.includes(textQuery) ? 0.05 : 0.12
        recordMatch(company, 'strong-name', TIER.STRONG_NAME, score)
        continue
      }
      if (
        oldNameNorm &&
        (oldNameNorm.includes(textQuery) || containsAllTokens(oldNameNorm, tokens))
      ) {
        const score = oldNameNorm.includes(textQuery) ? 0.05 : 0.12
        recordMatch(company, 'strong-old-name', TIER.STRONG_OLD_NAME, score)
      }
    }
  }

  // Pass 2: Typo-tolerant Fuse.js fuzzy matching on current & previous names.
  // Skip fuzzy matching on pure registration-number queries (e.g. "U63241UP2023...")
  // and cap length so very long garbage strings stay fast and produce no noise.
  const shouldRunFuzzy =
    textQuery.length >= 3 &&
    textQuery.length <= MAX_FUZZY_QUERY_LENGTH &&
    !(isNumberIntent && !textQuery.includes(' '))

  if (shouldRunFuzzy) {
    const maxScore =
      textQuery.length <= 4 ? FUSE_SHORT_QUERY_THRESHOLD : FUSE_BASE_THRESHOLD

    const nameHits = index.nameFuse
      .search(textQuery)
      .filter((hit) => (hit.score ?? 1) <= maxScore)
    const oldNameHits = index.oldNameFuse
      .search(textQuery)
      .filter((hit) => (hit.score ?? 1) <= maxScore)

    // Use a relative-gap cutoff anchored to the strongest fuzzy hit so
    // near-exact typos (e.g. "bluepeak chemcals") don't spill over into
    // weaker unrelated companies (e.g. "Bluepeak Steels").
    const allScores = [...nameHits, ...oldNameHits].map((hit) => hit.score ?? 1)
    const bestFuzzyScore = allScores.length > 0 ? Math.min(...allScores) : 1
    const effectiveCutoff = Math.min(maxScore, bestFuzzyScore + FUSE_RELATIVE_GAP)

    for (const hit of nameHits) {
      const score = hit.score ?? 1
      if (score <= effectiveCutoff) {
        recordMatch(hit.item.company, 'fuzzy-name', TIER.FUZZY_NAME, score)
      }
    }

    for (const hit of oldNameHits) {
      const score = hit.score ?? 1
      if (score <= effectiveCutoff) {
        recordMatch(hit.item.company, 'fuzzy-old-name', TIER.FUZZY_OLD_NAME, score)
      }
    }
  }

  return Array.from(bestMatches.values()).sort(compareResults)
}
