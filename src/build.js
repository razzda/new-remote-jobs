import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readLines, unpack } from './index-file.js';
import { byCountry, byRole, newest, pick } from './pick.js';
import { article, offerFor, page, readme } from './render.js';

const DAYS = 7, PER_PAGE = 60;

const STORE = 'https://apify.com/coppery_guardian';
/** The guides that lead to the two tools for lists of shops and businesses. */
export function newGuides(base) {
  const read = f => readFileSync(new URL(`../guides/${f}`, import.meta.url), 'utf8'), code = read('is-it-shopify.mjs').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const about = 'This page is made by the people behind the tool above.';
  return [
    ['site/guides/shopify-store-list.html', article({ base, path: 'guides/shopify-store-list.html', title: 'How to get a list of Shopify stores', intro: 'Shopify has no public list. Here is how to make one yourself, with a small script, and what we learned from opening 1,121 shops.', body: read('shopify-store-list.html').replace('{{code}}', () => code), about: `${about} It is not connected to Shopify.`,
      offer: offerFor({ heading: 'Need a few hundred stores?', text: 'Our tool opens the shops of a whole country for you and gives you those on Shopify, WooCommerce or 22 other systems, as a spreadsheet. You pay per store delivered.', links: [[`${STORE}/webshop-leads`, 'Shopify Store Leads on Apify', 'Any country, 24 shop systems'], [`${STORE}/webshop-leads/examples/shopify-stores-in-the-united-states`, 'Shopify stores in the US', 'Ready to run, 50 stores with email']] }) })],
    ['site/guides/businesses-without-a-website.html', article({ base, path: 'guides/businesses-without-a-website.html', title: 'How to find businesses without a website', intro: 'We counted 27,475 listings in Austin, Chicago and Miami to see which trades lack a website, and how many of those are real leads.', body: read('businesses-without-a-website.html'), about,
      offer: offerFor({ heading: 'Need a whole town?', text: 'Our tool finds businesses of any trade in any town, tries to find the website they may have, and lists the ones without. You pay per business delivered.', links: [[`${STORE}/local-business-leads`, 'No-Website Leads on Apify', 'Any trade, any town'], [`${STORE}/local-business-leads/examples/plumbers-without-a-website`, 'Plumbers in Texas', 'Ready to run, with phone numbers']] }) })],
    ['site/guides/no-website-by-city.html', article({ base, path: 'guides/no-website-by-city.html', title: 'Which US cities have the most businesses without a website?', intro: 'We counted 199,774 local businesses in 31 cities. The trade matters more than the city, and auto repair is far ahead.', body: read('no-website-by-city.html'), about,
      offer: offerFor({ heading: 'Want the names?', text: 'Our tool lists the businesses behind these numbers, for any trade in any town. It first tries to find the website they may have, and you pay per business delivered.', links: [[`${STORE}/local-business-leads`, 'No-Website Leads on Apify', 'Any trade, any town'], [`${STORE}/local-business-leads/examples/plumbers-without-a-website`, 'Plumbers in Texas', 'Ready to run, with phone numbers']] }) })],
  ];
}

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
  files.push(...newGuides(base));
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
