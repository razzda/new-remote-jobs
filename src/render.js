import { pay, place } from './pick.js';
import { scene } from './scene.js';

export const TOOLS = { remote: 'https://apify.com/coppery_guardian/remote-jobs', all: 'https://apify.com/coppery_guardian/company-jobs' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const md = s => String(s ?? '').replace(/\s+/g, ' ').replace(/[\\`*_{}[\]<>|~@#]/g, c => `&#${c.charCodeAt(0)};`);
const mdUrl = u => u.replace(/[()\s|<>]/g, c => `%${c.charCodeAt(0).toString(16)}`);
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const long = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const count = n => n.toLocaleString('en');

const link = (g, dir) => `<li><a href="${dir}${g.slug}.html">${esc(g.name)} <span>${count(g.jobs.length)}</span></a></li>`;
const links = (list, dir) => `<ul class="go">${list.map(g => link(g, dir)).join('')}</ul>`;
const row = j => `<li><a href="${esc(j.jobUrl)}" rel="nofollow noopener"><div><strong>${esc(j.title)}</strong><span>${esc(j.company)}</span></div><span>${esc(place(j))}</span><span class="pay">${esc(pay(j))}</span></a></li>`;
const weekday = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
function byDay(jobs) {
  const days = new Map();
  for (const j of jobs) { const d = weekday(j.postedAt); if (!days.has(d)) days.set(d, []); days.get(d).push(j); }
  return [...days].map(([d, list]) => `<h3>${d}</h3><ul class="jobs">${list.map(row).join('\n')}</ul>`).join('\n');
}
const ICON = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1 8l7-6 7 6v7H1z' fill='%23c20f71'/%3E%3C/svg%3E`;
const OFFER = `<section class="offer"><div class="wrap"><div><h2>Need the full list?</h2><p>This page shows the newest few. Our two search tools go through every opening and give you pay, skills, seniority and the full job text, as a spreadsheet or through an API. You pay per job.</p></div><div><a href="${TOOLS.remote}">Remote Jobs on Apify<small>Every remote opening, by title and country</small></a><a href="${TOOLS.all}">Career Site Jobs on Apify<small>Office and hybrid jobs too</small></a></div></div></section>`;

/** One page. `up` is the way back to the front page. */
export function page({ title, heading, intro, jobs, base, path, up = '', builtAt, roles, countries, front = false }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(intro)}"><link rel="canonical" href="${esc(base + path)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(intro)}"><meta property="og:image" content="${esc(base)}assets/banner.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${ICON}"><link rel="stylesheet" href="${up}assets/style.css"></head>
<body><header class="hero${front ? '' : ' small'}">${scene}<div class="wrap"><a class="home" href="${up || './'}">New remote jobs</a><h1>${esc(heading)}</h1><p>${esc(intro)}</p></div></header>
<main><div class="wrap">${front ? `<h2>Pick your line of work</h2>${links(roles, 'jobs/')}` : ''}<h2>${front ? 'Posted most recently' : 'Newest first'}</h2>${byDay(jobs)}</div>
${OFFER}<div class="wrap">${front ? '' : `<h2>Other lines of work</h2>${links(roles, `${up}jobs/`)}`}${countries.length ? `<h2>By country</h2>${links(countries, `${up}in/`)}` : ''}</div></main>
<footer class="wrap"><p>Guides: ${GUIDES.map(g => `<a href="${up}${g.path}">${esc(g.short)}</a>`).join(' · ')}</p><p>Updated ${long(builtAt)}. Jobs are read once a day from the companies' public job boards, and every link goes to the company's own job page. A job can close during the day. This page is made by the people behind the two tools above and is not connected to the companies listed.</p></footer></body></html>
`;
}

export const GUIDES = [
  { path: 'guides/job-board-apis.html', short: "List a company's open jobs" },
  { path: 'guides/shopify-store-list.html', short: 'Get a list of Shopify stores' },
  { path: 'guides/businesses-without-a-website.html', short: 'Find businesses without a website' },
  { path: 'guides/no-website-by-city.html', short: 'US cities with the most businesses without a website' },
];
/** The box at the end of an article, for one tool with two ways in. */
export const offerFor = ({ heading, text, links }) => `<section class="offer"><div class="wrap"><div><h2>${esc(heading)}</h2><p>${esc(text)}</p></div><div>${links.map(([url, name, about]) => `<a href="${esc(url)}">${esc(name)}<small>${esc(about)}</small></a>`).join('')}</div></div></section>`;

/** An article, in the same frame as the lists. `body` is our own HTML. */
export function article({ title, intro, body, base, path, offer = OFFER, about = 'This page is made by the people behind the two tools above. It is not connected to Greenhouse, Lever or Ashby.' }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(intro)}"><link rel="canonical" href="${esc(base + path)}"><meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(intro)}"><meta property="og:image" content="${esc(base)}assets/banner.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${ICON}"><link rel="stylesheet" href="../assets/style.css"></head>
<body><header class="hero small">${scene}<div class="wrap"><a class="home" href="../">New remote jobs</a><h1>${esc(title)}</h1><p>${esc(intro)}</p></div></header>
<main><article class="wrap">${body}</article>${offer}</main>
<footer class="wrap"><p>${about}</p><p>More guides: ${GUIDES.filter(g => g.path !== path).map(g => `<a href="../${g.path}">${esc(g.short)}</a>`).join(' · ')}</p></footer></body></html>
`;
}

const table = jobs => `| Job | Company | Where | Pay | Posted |\n| --- | --- | --- | --- | --- |\n${jobs.map(j => `| [${md(j.title)}](${mdUrl(j.jobUrl)}) | ${md(j.company)} | ${md(place(j))} | ${md(pay(j))} | ${day(j.postedAt)} |`).join('\n')}`;

export function readme({ total, jobs, groups, roles, countries, base, builtAt }) {
  return `[![A person working at the window of a house by the sea](assets/banner.png)](${base})

# New remote jobs, updated every day

**${count(total)} remote jobs** were posted in the last seven days on the job boards of the companies we follow. This list shows the newest. Every link goes to the company's own job page, not to another job site.

Updated ${long(builtAt)}. Easier to read on a phone: **[open the website](${base})**.

**By job:** ${roles.map(r => `[${r.name}](${base}jobs/${r.slug}.html) (${count(r.jobs.length)})`).join(' · ')}

**By country:** ${countries.slice(0, 20).map(c => `[${c.name}](${base}in/${c.slug}.html) (${count(c.jobs.length)})`).join(' · ')}

## Newest

${table(jobs)}

${groups.map(g => `## ${g.name}\n\n${table(g.top)}\n\n[More: ${g.name.toLowerCase().replace(/\b(ai|qa|hr)\b/g, w => w.toUpperCase()).replace('devops', 'DevOps')}](${base}jobs/${g.slug}.html)`).join('\n\n')}

## Need all of them?

- **[Remote Jobs](${TOOLS.remote})** searches every remote opening in the list by title and country. You get pay, skills, seniority and the full job text as a spreadsheet, JSON or through an API, and you pay per job.
- **[Career Site Jobs](${TOOLS.all})** does the same for all jobs, office and hybrid included.

Both run on Apify and are made by the same people as this list.

## Do it yourself

[How to list any company's open jobs from Greenhouse, Lever and Ashby](${base}guides/job-board-apis.html), with a small script and what we learned from reading 16,000 job boards.

## About

Jobs are read once a day from the companies' public job boards on Greenhouse, Lever, Ashby, Teamtailor, Recruitee and Breezy. A job can close during the day. Pay is shown when the company gives it in a separate field. This list is not connected to the companies in it.
`;
}
