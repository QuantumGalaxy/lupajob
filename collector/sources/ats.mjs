// Employer hiring-system feeds. Each source has map(json, co) (pure, tested with fixtures) and fetch(co).
// All of these are public, documented job-board endpoints that employers publish for job seekers. No login.
import { getJSON, structuredSalary, sleep } from '../lib.mjs';

export const greenhouse = {
  // https://developers.greenhouse.io/job-board.html
  url: co => `https://boards-api.greenhouse.io/v1/boards/${co.token}/jobs?content=true&pay_transparency=true`,
  map: (json, co) => (json.jobs || []).map(j => {
    const pay = (j.pay_input_ranges || [])[0];
    return {
      source: 'greenhouse', sourceId: `${co.token}-${j.id}`, company: co.name, title: j.title, url: j.absolute_url,
      location: j.location?.name, locations: (j.offices || []).map(o => o.location || o.name).filter(Boolean),
      postedAt: j.first_published || j.updated_at, description: j.content, department: j.departments?.[0]?.name,
      salary: pay ? structuredSalary(pay.min_cents / 100, pay.max_cents / 100, pay.currency_type, 'year', co.country) : null,
    };
  }),
  async fetch(co) { return this.map(await getJSON(this.url(co)), co); },
};

export const lever = {
  // https://github.com/lever/postings-api
  url: co => `https://api${co.eu ? '.eu' : ''}.lever.co/v0/postings/${co.token}?mode=json`,
  map: (json, co) => (Array.isArray(json) ? json : []).map(j => ({
    source: 'lever', sourceId: `${co.token}-${j.id}`, company: co.name, title: j.text, url: j.hostedUrl,
    location: j.categories?.location, locations: j.categories?.allLocations || [],
    remote: j.workplaceType === 'remote', country: j.country || undefined,
    postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
    description: [j.descriptionPlain, ...(j.lists || []).map(l => l.text + '\n' + (l.content || ''))].join('\n'),
    department: j.categories?.team, type: j.categories?.commitment,
    salary: j.salaryRange ? structuredSalary(j.salaryRange.min, j.salaryRange.max, j.salaryRange.currency, (j.salaryRange.interval || '').replace('per-', ''), co.country) : null,
  })),
  async fetch(co) { return this.map(await getJSON(this.url(co)), co); },
};

export const ashby = {
  // https://developers.ashbyhq.com/docs/public-job-posting-api
  url: co => `https://api.ashbyhq.com/posting-api/job-board/${co.token}?includeCompensation=true`,
  map: (json, co) => (json.jobs || []).filter(j => j.isListed !== false).map(j => {
    const comp = (j.compensation?.summaryComponents || []).find(c => /salary/i.test(c.compensationType));
    const addr = j.address?.postalAddress;
    return {
      source: 'ashby', sourceId: `${co.token}-${j.id}`, company: co.name, title: j.title, url: j.jobUrl,
      location: addr ? [addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean).join(', ') : j.location,
      locations: [j.location, ...(j.secondaryLocations || []).map(s => s.location)].filter(Boolean),
      remote: j.isRemote || j.workplaceType === 'Remote', postedAt: j.publishedAt, description: j.descriptionPlain || j.descriptionHtml,
      department: j.department, type: j.employmentType,
      salary: comp ? structuredSalary(comp.minValue, comp.maxValue, comp.currencyCode, String(comp.interval || '1 YEAR').toLowerCase(), co.country) : null,
    };
  }),
  async fetch(co) { return this.map(await getJSON(this.url(co)), co); },
};

export const smartrecruiters = {
  // https://developers.smartrecruiters.com/docs/posting-api
  url: (co, offset) => `https://api.smartrecruiters.com/v1/companies/${co.token}/postings?limit=100&offset=${offset}`,
  map: (json, co) => (json.content || []).map(j => ({
    source: 'smartrecruiters', sourceId: `${co.token}-${j.id}`, company: co.name, title: j.name,
    url: `https://jobs.smartrecruiters.com/${co.token}/${j.id}`,
    location: [j.location?.city, j.location?.region, j.location?.country?.toUpperCase?.()].filter(Boolean).join(', '),
    country: ({ us: 'US', ca: 'CA', in: 'IN', mx: 'MX' })[String(j.location?.country || '').toLowerCase()],
    remote: !!j.location?.remote, postedAt: j.releasedDate, description: '', department: j.department?.label, type: j.typeOfEmployment?.label,
  })),
  async fetch(co) {
    const out = [];
    for (let off = 0; off < 1000; off += 100) {
      const json = await getJSON(this.url(co, off)); out.push(...this.map(json, co));
      if (!json.content?.length || off + 100 >= (json.totalFound || 0)) break; await sleep(400);
    }
    return out;
  },
};

export const workable = {
  url: co => `https://apply.workable.com/api/v1/widget/accounts/${co.token}`,
  map: (json, co) => (json.jobs || []).map(j => ({
    source: 'workable', sourceId: `${co.token}-${j.shortcode}`, company: co.name || json.name, title: j.title, url: j.url || j.shortlink,
    location: [j.city, j.state, j.country].filter(Boolean).join(', '), remote: !!j.telecommuting,
    postedAt: j.published_on || j.created_at, description: j.description || '', department: j.department, type: j.employment_type,
  })),
  async fetch(co) { return this.map(await getJSON(this.url(co)), co); },
};

export const recruitee = {
  url: co => `https://${co.token}.recruitee.com/api/offers/`,
  map: (json, co) => (json.offers || []).filter(j => j.status !== 'closed').map(j => ({
    source: 'recruitee', sourceId: `${co.token}-${j.id}`, company: co.name, title: j.title, url: j.careers_url,
    location: [j.city, j.state_name, j.country].filter(Boolean).join(', '), country: j.country_code || undefined,
    remote: !!j.remote, postedAt: j.published_at || j.created_at, description: (j.description || '') + '\n' + (j.requirements || ''),
    department: j.department,
    salary: j.salary?.min ? structuredSalary(j.salary.min, j.salary.max, j.salary.currency, j.salary.period, co.country) : null,
  })),
  async fetch(co) { return this.map(await getJSON(this.url(co)), co); },
};

export const workday = {
  // Workday career sites expose a public JSON search used by their own pages.
  // co.token = "tenant/wd5/site", e.g. "nvidia/wd5/NVIDIAExternalCareerSite"
  parts: co => { const [tenant, wd, site] = co.token.split('/'); return { tenant, wd, site, base: `https://${tenant}.${wd}.myworkdayjobs.com` }; },
  postedDaysAgo(s) {
    const t = String(s || '').toLowerCase();
    if (/today/.test(t)) return 0; if (/yesterday/.test(t)) return 1;
    const m = t.match(/(\d+)\+?\s*days?/); return m ? +m[1] : null;
  },
  map(json, co, now = Date.now()) {
    const { base, site } = this.parts(co);
    return (json.jobPostings || []).filter(j => j.title && j.externalPath).map(j => {
      const d = this.postedDaysAgo(j.postedOn);
      return {
        source: 'workday', sourceId: `${co.token.split('/')[0]}-${j.externalPath.split('_').pop()}`, company: co.name, title: j.title,
        url: `${base}/en-US/${site}${j.externalPath}`, location: j.locationsText, country: co.country || undefined,
        postedAt: d != null ? new Date(now - d * 864e5).toISOString() : null, description: (j.bulletFields || []).join(' · '),
        postedOnText: j.postedOn,
      };
    });
  },
  async fetch(co) {
    const { base, tenant, site } = this.parts(co); const out = [];
    const facets = co.facets || {};
    let total = null;
    for (let off = 0; off < (co.max || 400); off += 20) {
      const json = await getJSON(`${base}/wday/cxs/${tenant}/${site}/jobs`, { method: 'POST', retries: 3, backoff: 20000, headers: { origin: base, referer: `${base}/en-US/${site}`, 'accept-language': 'en-US' },
        body: { appliedFacets: facets, limit: 20, offset: off, searchText: co.search || '' } });
      if (total == null) total = json.total || 0; // Workday only sends the total on the first page
      out.push(...this.map(json, co));
      if (!json.jobPostings?.length || off + 20 >= total) break; await sleep(3000);
    }
    return out;
  },
};

export const SOURCES = { greenhouse, lever, ashby, smartrecruiters, workable, recruitee, workday };
