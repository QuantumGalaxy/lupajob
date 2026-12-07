# LupaJob — free tools for job seekers

Free, no sign-in, nothing stored on a server. USA, Canada, India and Mexico.

```
site/        the website (plain HTML/CSS/JS, no build step) — this is what Cloudflare Pages serves
collector/   daily job collector (Node 20+, no npm packages) → writes site/data/*.json
functions/   one Cloudflare Pages Function: anonymous salary sharing (/api/salary)
worker/      database schema for salary sharing (Cloudflare D1)
.github/     the daily "Collect jobs" workflow (GitHub Actions)
```

## Try it on your computer
    npm run collect:sample     # builds sample job data from collector/fixtures (fictional companies)
    npm run serve              # then open http://localhost:8000
(`npm run serve` just runs `python3 -m http.server 8000 -d site`. ES modules don't work from a double-clicked file.)

## Go live — everything on free plans
1. **GitHub** (free): create a *public* repository and upload this whole folder. Public repos get free unlimited GitHub Actions minutes.
2. **Cloudflare Pages** (free): dash.cloudflare.com → Workers & Pages → Create → Pages → *Connect to Git* → pick the repo.
   - Framework preset: None · Build command: *(leave empty)* · Build output directory: `site`
   - Every push (including the daily job update) redeploys the site automatically.
3. **Domain**: Pages project → Custom domains → add your domain. If it's on GoDaddy, switch GoDaddy's nameservers to the two Cloudflare shows you.
4. **Daily jobs**: GitHub repo → Actions → "Collect jobs" → *Run workflow* once to test. After that it runs every day at 09:17 UTC.
   - Check `site/data/meta.json` → `sources` to see which company feeds worked. Fix or remove failed ones in `collector/companies.json`.
5. **More jobs (optional, free keys)** — GitHub → Settings → Secrets and variables → Actions → New secret:
   - `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` from developer.adzuna.com (good for India and Mexico local jobs; pages must credit Adzuna — the Jobs page already does)
   - `JOOBLE_KEY` from jooble.org/api/about
6. **Salary sharing (optional)**: Cloudflare → Workers & Pages → D1 → Create database `lupajob`. Run `worker/schema.sql` in its Console.
   Then Pages project → Settings → Bindings → add D1 database, variable name `DB`. Settings → Variables → add secret `SALT` (any long random text).
   Without this, the share form simply says "Sharing opens when the site launches".

## Adding employers
Edit `collector/companies.json`. Find the company's careers page:
- `boards.greenhouse.io/<token>` or `job-boards.greenhouse.io/<token>` → `{"ats": "greenhouse", "token": "<token>"}`
- `jobs.lever.co/<token>` → lever · `jobs.ashbyhq.com/<token>` → ashby · `apply.workable.com/<token>` → workable
- `<tenant>.wd5.myworkdayjobs.com/<site>` → `{"ats": "workday", "token": "<tenant>/wd5/<site>"}`
- `jobs.smartrecruiters.com/<Company>` → smartrecruiters · `<token>.recruitee.com` → recruitee
Add `"country": "IN"` (or MX/CA/US) when every job is in one country.

## Rules we keep
- Only public employer feeds and official free APIs. No scraping of LinkedIn, Indeed, Naukri, Glassdoor or Google.
- Every job links back to the original posting.
- No accounts. Users' resumes, trackers and answers stay in their own browser.
- Salary shares: no names, no IP stored (only a salted monthly hash for rate limits), groups under 5 people never shown.
