import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readLines, unpack } from './index-file.js';
import { byCountry, byRole, newest, pick } from './pick.js';
import { article, page, readme } from './render.js';

const DAYS = 7, PER_PAGE = 60;

/** Makes every page from the jobs. Returns [path, text] pairs. */
export function makePages(all, { base, builtAt, now = builtAt }) {
  const jobs = pick(all, { now, days: DAYS });
  const roles = byRole(jobs).filter(r => r.jobs.length >= 5), countries = byCountry(jobs);
  const shared = { base, builtAt, roles, countries };
  const files = [['site/index.html', page({ ...shared, front: true, path: '', title: 'New remote jobs, updated every day', heading: 'New remote jobs, every day', intro: `${jobs.length.toLocaleString('en')} remote jobs posted in the last seven days, straight from the companies' own job boards.`, jobs: newest(jobs, PER_PAGE, 2) })]];
  for (const [dir, groups, title] of [['jobs', roles, g => `Remote jobs: ${g.name}`], ['in', countries, g => `Remote jobs in ${/^(United|Netherlands|Philippines|Czech)/.test(g.name) ? 'the ' : ''}${g.name}`]]) for (const g of groups) {
    files.push([`site/${dir}/${g.slug}.html`, page({ ...shared, up: '../', path: `${dir}/${g.slug}.html`, title: `${title(g)} (${g.jobs.length.toLocaleString('en')} new this week)`, heading: title(g), intro: `${g.jobs.length.toLocaleString('en')} posted in the last seven days, straight from the companies' own job boards.${g.jobs.length > PER_PAGE ? ' These are the newest.' : ''}`, jobs: newest(g.jobs, PER_PAGE) })]);
  }
  const read = f => readFileSync(new URL(`../guides/${f}`, import.meta.url), 'utf8');
  const code = read('list-open-jobs.mjs').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;');
  files.push(['site/guides/job-board-apis.html', article({ base, path: 'guides/job-board-apis.html', title: "How to list any company's open jobs", intro: 'Greenhouse, Lever and Ashby all publish their job boards as JSON. A small script, and what we learned from reading 16,000 of them.', body: read('job-board-apis.html').replace('{{code}}', () => code) })]);
  const pages = files.map(([f]) => f.slice(5)).map(p => (p === 'index.html' ? '' : p));
  files.push(['site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => `<url><loc>${base}${p}</loc><lastmod>${new Date(builtAt).toISOString().slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`]);
  files.push(['site/.nojekyll', '']);
  files.push(['README.md', readme({ total: jobs.length, jobs: newest(jobs, 25, 1), groups: roles.map(r => ({ ...r, top: newest(r.jobs, 8, 1) })), roles, countries, base, builtAt })]);
  return { files, total: jobs.length };
}

async function load(url, what) {
  for (let attempt = 1; ; attempt++) {
    // The address works like a password, so no error may show it.
    try { const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (r.ok) return Buffer.from(await r.arrayBuffer()); if (attempt === 4) throw new Error(`HTTP ${r.status}`); }
    catch (e) { if (attempt === 4) throw new Error(`${what} could not be read (${/^HTTP/.test(e.message) ? e.message : e.name})`); }
    await new Promise(r => setTimeout(r, attempt * 3000));
  }
}

if (import.meta.main) {
  try {
    if (!process.env.JOBS_LIST_URL) throw new Error('The secret JOBS_LIST_URL is not set');
    const manifest = JSON.parse(await load(process.env.JOBS_LIST_URL, 'The job list')), jobs = [];
    const builtAt = Date.parse(manifest.builtAt);
    if (Date.now() - builtAt > 3 * 864e5) throw new Error('The job list is more than three days old, so the pages were left as they are');
    for (const f of manifest.files) if (f.days != null && f.days <= DAYS && f.jobs) for await (const line of readLines(await load(f.url, `The file for ${f.days} days`))) jobs.push(unpack(line));
    const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? 'owner/new-remote-jobs').split('/');
    const { files, total } = makePages(jobs, { base: `https://${owner.toLowerCase()}.github.io/${repo}/`, builtAt });
    if (total < 200) throw new Error(`Only ${total} remote jobs found, so the pages were left as they are`);
    rmSync('site', { recursive: true, force: true });
    for (const d of ['site/jobs', 'site/in', 'site/guides']) mkdirSync(d, { recursive: true });
    cpSync('assets', 'site/assets', { recursive: true });
    cpSync('static', 'site', { recursive: true });
    for (const [path, text] of files) writeFileSync(path, text);
    console.log(`${total} remote jobs on ${files.length - 3} pages.`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
