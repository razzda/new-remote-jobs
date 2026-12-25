import { pay, place } from './pick.js';

export const TOOLS = { remote: 'https://apify.com/coppery_guardian/remote-jobs', all: 'https://apify.com/coppery_guardian/company-jobs' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const md = s => String(s ?? '').replace(/\s+/g, ' ').replace(/[\\`*_{}[\]<>|~@#]/g, c => `&#${c.charCodeAt(0)};`);
const mdUrl = u => u.replace(/[()\s|<>]/g, c => `%${c.charCodeAt(0).toString(16)}`);
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const long = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const count = n => n.toLocaleString('en');

const CSS = `:root{--bg:#f4f6f7;--card:#fff;--ink:#14181b;--soft:#59646c;--line:#dce2e6;--link:#a80d0b;--mark:#c8100e}
@media(prefers-color-scheme:dark){:root{--bg:#131719;--card:#1b2124;--ink:#e9edef;--soft:#9aa6ae;--line:#2c3539;--link:#ff8f86;--mark:#e5433c}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main,header,footer{max-width:760px;margin:0 auto;padding:0 16px}header{padding-top:28px}a{color:var(--link)}
.home{font-weight:700;color:var(--ink);text-decoration:none}.home::before{content:"";display:inline-block;width:.7em;height:.7em;border-radius:50%;background:var(--mark);margin-right:.45em}
h1{font-size:clamp(1.6rem,6vw,2.2rem);line-height:1.15;margin:20px 0 8px;text-wrap:balance}h2{font-size:1.15rem;margin:36px 0 10px}p{margin:0 0 12px}.soft{color:var(--soft)}
.jobs{list-style:none;margin:20px 0 0;padding:0;background:var(--card);border:1px solid var(--line);border-radius:10px}.jobs li{padding:13px 16px;border-top:1px solid var(--line)}.jobs li:first-child{border-top:0}
.jobs a{font-weight:600;text-decoration:none;overflow-wrap:anywhere}.jobs a:hover{text-decoration:underline}.jobs div{color:var(--soft);font-size:.93rem;overflow-wrap:anywhere}.jobs b{color:var(--ink);font-weight:600}
.links{display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:0;list-style:none}.links a{display:block;padding:7px 12px;background:var(--card);border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none;font-size:.95rem}.links a:hover{border-color:var(--mark)}.links span{color:var(--soft)}
.more{margin:28px 0 0;padding:16px 18px;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--mark);border-radius:10px}.more p:last-child{margin:0}
footer{padding-top:28px;padding-bottom:40px;color:var(--soft);font-size:.9rem}`;

const row = j => `<li><a href="${esc(j.jobUrl)}" rel="nofollow noopener">${esc(j.title)}</a><div><b>${esc(j.company)}</b> · ${esc([place(j), pay(j), day(j.postedAt)].filter(Boolean).join(' · '))}</div></li>`;
const pills = (list, dir) => `<ul class="links">${list.map(g => `<li><a href="${dir}${g.slug}.html">${esc(g.name)} <span>${count(g.jobs.length)}</span></a></li>`).join('')}</ul>`;
const OFFER = `<div class="more"><p><strong>Need all of them?</strong> This page shows the newest few. <a href="${TOOLS.remote}">Remote Jobs</a> searches every remote opening in the list and gives you pay, skills, seniority and the full job text as a spreadsheet or through an API. You pay per job. For office and hybrid jobs too, use <a href="${TOOLS.all}">Career Site Jobs</a>.</p><p class="soft">Both are made by the same people as this page.</p></div>`;

/** One page. `up` is the way back to the front page. */
export function page({ title, heading, intro, jobs, base, path, up = '', builtAt, roles, countries, front = false }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(intro)}"><link rel="canonical" href="${esc(base + path)}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='7' fill='%23c8100e'/%3E%3C/svg%3E"><style>${CSS}</style></head>
<body><header><a class="home" href="${up || './'}">New Remote Jobs</a></header><main><h1>${esc(heading)}</h1><p>${esc(intro)}</p><p class="soft">Updated ${long(builtAt)}. Links go to the company's own job page.</p>
${front ? `<h2>By job</h2>${pills(roles, 'jobs/')}<h2>Newest</h2>` : ''}<ul class="jobs">${jobs.map(row).join('\n')}</ul>
${OFFER}${front ? '' : `<h2>Other jobs</h2>${pills(roles, `${up}jobs/`)}`}<h2>By country</h2>${pills(countries, `${up}in/`)}</main>
<footer>Jobs are read once a day from the companies' public job boards. A job can close during the day. Not connected to the companies listed.</footer></body></html>
`;
}

const table = jobs => `| Job | Company | Where | Pay | Posted |\n| --- | --- | --- | --- | --- |\n${jobs.map(j => `| [${md(j.title)}](${mdUrl(j.jobUrl)}) | ${md(j.company)} | ${md(place(j))} | ${md(pay(j))} | ${day(j.postedAt)} |`).join('\n')}`;

export function readme({ total, jobs, groups, roles, countries, base, builtAt }) {
  return `# New remote jobs, updated every day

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

## About

Jobs are read once a day from the companies' public job boards on Greenhouse, Lever, Ashby, Teamtailor, Recruitee and Breezy. A job can close during the day. Pay is shown when the company gives it in a separate field. This list is not connected to the companies in it.
`;
}
