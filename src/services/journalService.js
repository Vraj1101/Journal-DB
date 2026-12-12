import { api } from './api.js';

/**
 * Search / filter / sort / paginate journals — fully server-side against
 * the real PostgreSQL JournalDB (see backend/app/repositories/journal_repository.py).
 */
export async function searchJournals({
  query = '',
  subjects = [],
  abdc = [],
  abs = [],
  scimago = [],
  publishers = [],
  ft50 = null,
  sort = 'relevance',
  page = 1,
  limit = 10
} = {}) {
  return api.get('/search', {
    q: query,
    subject: subjects,
    abdc,
    abs,
    scimago,
    publisher: publishers,
    ft50: ft50 === null ? undefined : ft50,
    sort,
    page,
    limit
  });
}

/**
 * Get a single journal by ID.
 */
export async function getJournalById(id) {
  try {
    return await api.get(`/journals/${id}`);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

/**
 * Get related journals for a given journal ID.
 */
export async function getRelatedJournals(id, limit = 4) {
  return api.get(`/journals/${id}/related`, { limit });
}

/**
 * Chronological ranking history across all sources/years.
 */
export async function getJournalHistory(id) {
  const res = await api.get(`/journals/${id}/history`);
  return res.history;
}

/**
 * Metrics history (SJR / h-index / documents / citations by year).
 */
export async function getJournalMetricsHistory(id) {
  const res = await api.get(`/journals/${id}/metrics`);
  return res.metrics;
}

/**
 * Ranking Explorer dataset for the /rankings page — filtered/sorted/paginated
 * server-side by source + edition year.
 */
export async function getRankingsExplorerData({
  source = 'abdc',
  year = '2025',
  subject = 'All',
  query = '',
  sort = 'rating',
  order = 'desc',
  page = 1,
  limit = 15
} = {}) {
  return api.get('/rankings', {
    source: source.toUpperCase(),
    year,
    subject: subject === 'All' ? undefined : subject,
    q: query,
    sort,
    order,
    page,
    limit
  });
}

/**
 * Edition years actually available for a ranking source.
 */
export async function getRankingYears(source) {
  const res = await api.get('/rankings/years', { source: source.toUpperCase() });
  return res.years;
}

/**
 * Compare 2-4 journals by ID.
 */
export async function compareJournals(journalIds) {
  const res = await api.post('/compare', { journal_ids: journalIds });
  return res.journals;
}

/**
 * Analytics page aggregated statistics — computed in PostgreSQL.
 */
export async function getAnalyticsData() {
  return api.get('/analytics');
}

/**
 * Instant autocomplete suggestions for header / home search inputs.
 */
export async function getSuggestions(query) {
  if (!query || query.trim().length < 2) return [];
  return api.get('/search/suggestions', { q: query });
}
