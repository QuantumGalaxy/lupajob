// Free aggregator APIs that fill the gaps employer feeds leave (local, non-tech, India and Mexico jobs).
// Keys come from environment variables (GitHub Actions secrets). A source with no key is skipped.
import { getJSON, structuredSalary, sleep } from '../lib.mjs';

const CC = { US: 'us', CA: 'ca', IN: 'in', MX: 'mx' };

export const adzuna = {
  // https://developer.adzuna.com — free key. Terms: show "Jobs by Adzuna" and link with redirect_url.
  enabled: () => !!(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
  url: (country, page, what, where) => `https://api.adzuna.com/v1/api/jobs/${CC[country]}/search/${page}?app_id=${process.env.ADZUNA_APP_ID}&app_key=${process.env.ADZUNA_APP_KEY}&results_per_page=50&max_days_old=30&what=${encodeURIComponent(what || '')}&where=${encodeURIComponent(where || '')}&content-type=application/json`,
  map: (json, country) => (json.results || []).map(j => ({
    source: 'adzuna', sourceId: String(j.id), company: j.company?.display_name || '', title: j.title, url: j.redirect_url,
    location: j.location?.display_name, country, postedAt: j.created, description: j.description, type: j.contract_time,
    // Adzuna marks estimated pay with salary_is_predicted — we only keep real posted pay
    salary: j.salary_min && j.salary_is_predicted !== '1' ? structuredSalary(j.salary_min, j.salary_max, null, 'year', country) : null,
    lat: j.latitude, lng: j.longitude,
  })),
  async fetch({ country, queries = [''], where = [''], pages = 2 }) {
    const out = [];
    for (const what of queries) for (const w of where) for (let p = 1; p <= pages; p++) {
      const json = await getJSON(this.url(country, p, what, w)); out.push(...this.map(json, country));
      if ((json.results || []).length < 50) break; await sleep(1200);
    }
    return out;
  },
};

export const jooble = {
  // https://jooble.org/api/about — free key, POST https://jooble.org/api/{key}
  enabled: () => !!process.env.JOOBLE_KEY,
  map: (json, country) => (json.jobs || []).map(j => ({
    source: 'jooble', sourceId: String(j.id), company: j.company || '', title: j.title, url: j.link,
    location: j.location, country, postedAt: j.updated, description: j.snippet, type: j.type, salaryText: j.salary,
  })),
  async fetch({ country, queries = [''], where = [''], pages = 2 }) {
    const host = { US: 'jooble.org', CA: 'ca.jooble.org', IN: 'in.jooble.org', MX: 'mx.jooble.org' }[country];
    const out = [];
    for (const keywords of queries) for (const location of where) for (let page = 1; page <= pages; page++) {
      const json = await getJSON(`https://${host}/api/${process.env.JOOBLE_KEY}`, { method: 'POST', body: { keywords, location, page: String(page) } });
      out.push(...this.map(json, country)); if ((json.jobs || []).length < 20) break; await sleep(1200);
    }
    return out;
  },
};

export const freehire = {
  // https://freehire.me — open-source aggregator of employer career boards, public API, no key. Tech-heavy.
  // The response shape is read defensively; set FREEHIRE=off to skip.
  enabled: () => process.env.FREEHIRE !== 'off',
  map: (json, country) => (json.jobs || json.data || json.items || json.results || []).map(j => ({
    source: 'freehire', sourceId: String(j.id || j.slug || j.url), company: j.company?.name || j.company_name || j.company || '',
    title: j.title, url: j.url || j.apply_url || j.source_url, location: j.location || j.locations?.join?.('; ') || '',
    country: (j.country || j.country_code || country || '').toUpperCase() || country, remote: !!(j.remote || j.is_remote),
    postedAt: j.published_at || j.posted_at || j.created_at, description: j.description || j.summary || '',
    salary: j.salary_min ? structuredSalary(j.salary_min, j.salary_max, j.salary_currency, j.salary_period || 'year', country) : null,
  })),
  async fetch({ country, pages = 3 }) {
    const out = [];
    for (let page = 1; page <= pages; page++) {
      const json = await getJSON(`https://freehire.me/api/v1/jobs?country=${CC[country]}&limit=100&page=${page}`);
      const got = this.map(json, country); out.push(...got); if (got.length < 100) break; await sleep(1000);
    }
    return out;
  },
};

export const AGGREGATORS = { adzuna, jooble, freehire };
