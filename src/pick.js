import { countryName } from './country.js';

// Left out: job sites that repost, paid surveys, and insurance agencies with thousands of copies of one advert.
const SKIPPED = new Set(['lever jobgether', 'lever usasurveyjob', 'lever aogarciaagency', 'lever globalelitecareers']);
const isRemote = job => job.workplace === 'remote' || (job.workplace == null && /\bremote\b/i.test(job.locations.join(' | ')));
// Standing sign-up forms are not openings.
const NOT_A_JOB = /\b(talent (pool|community|network)|general (application|interest)|future opportunit|open application|spontaneous|expression of interest|speculative|interested in joining|join our team|test job|do not apply)/i;
const LATIN = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u;

export const ROLES = [
  ['software-engineer', 'Software engineer', /\b(software|backend|back[- ]end|full[- ]?stack|application|platform|golang|python|java|ruby|php|\.net|rust) (engineer|developer|entwickler)|\b(software development engineer|web developer|programmer)\b/i],
  ['frontend-developer', 'Frontend developer', /\b(front[- ]?end|react|angular|vue|javascript|typescript|ui) (\w+ )?(engineer|developer|entwickler)/i],
  ['mobile-developer', 'Mobile developer', /\b(ios|android|mobile|flutter|react native)\b.*\b(engineer|developer|entwickler)/i],
  ['devops-engineer', 'DevOps and cloud', /\b(devops|sre|site reliability|cloud (engineer|architect)|infrastructure engineer|platform engineer|kubernetes)\b/i],
  ['machine-learning', 'AI and machine learning', /\b(machine learning|ml|ai|llm|deep learning|nlp|computer vision)\b.*\b(engineer|scientist|researcher|developer|architect)|\b(research scientist|applied scientist)\b/i],
  ['engineering-manager', 'Engineering manager', /\bengineering manager\b|\bmanager,? (of )?(software )?engineering\b|\b(head|director|vp|vice president),? (of )?(software |product )?engineering\b|\bcto\b/i],
  ['solutions-engineer', 'Solutions engineer', /\b(solutions?|sales|forward deployed|deployed|customer|field|implementation|integration) (engineer|architect|consultant)/i],
  ['data-analyst', 'Data analyst', /\b(data|bi|business intelligence|analytics|product|reporting|insights) analyst\b|\banalytics engineer\b/i],
  ['data-engineer', 'Data engineering, science', /\bdata (engineer|scientist|architect)|\bdatabase (engineer|administrator)/i],
  ['security', 'Security', /\b(security|cybersecurity|infosec|penetration|soc analyst|threat)\b(?!.*\b(guard|officer)\b)/i],
  ['quality-assurance', 'Testing and QA', /\b(qa|quality assurance|sdet|test (engineer|automation)|tester)\b/i],
  ['product-manager', 'Product manager', /\bproduct (manager|owner|lead)|\b(head|director|vp|vice president),? (of )?product\b(?! (marketing|design))/i],
  ['project-manager', 'Project and program manager', /\b(project|program|programme|delivery) manager|\bscrum master\b/i],
  ['designer', 'Designer', /\b(ux|ui|product|graphic|visual|web|brand|motion|interaction|service) (\w+ )?designer\b|\b(ux|user) research/i],
  ['marketing', 'Marketing', /\b(marketing|seo|growth|social media|brand manager|demand generation|content (strategist|manager)|copywriter)\b/i],
  ['writer-editor', 'Writer and editor', /\b(writer|editor|copywriter|journalist|translator)\b/i],
  ['account-executive', 'Account executive', /\baccount executive\b/i],
  ['sales', 'Sales', /\b(sales|business development|account manager|bdr|sdr)\b/i],
  ['customer-support', 'Customer support', /\b(customer (support|service|care|experience)|support (specialist|agent|representative|engineer)|help ?desk|technical support)\b/i],
  ['customer-success', 'Customer success', /\b(customer success|onboarding (specialist|manager)|implementation (specialist|manager|consultant))\b/i],
  ['recruiter-hr', 'Recruiting and HR', /\b(recruiter|recruiting|talent acquisition|hr|human resources|people (operations|partner)|sourcer)\b/i],
  ['finance-accounting', 'Finance and accounting', /\b(accountant|accounting|accounts (payable|receivable)|finance|financial|controller|bookkeeper|payroll|tax|audit)/i],
  ['legal', 'Legal and compliance', /\b(counsel|attorney|lawyer|paralegal|legal|compliance)\b/i],
  ['healthcare', 'Healthcare', /\b(nurse|rn|therapist|physician|psychiatr\w+|psycholog\w+|clinician|clinical|counselor|medical|dietitian)\b/i],
  ['teacher', 'Teaching and training', /\b(teacher|tutor|instructor|professor|instructional designer|trainer)\b/i],
  ['assistant-operations', 'Assistant and operations', /\b(assistant|administrator|office manager|data entry|operations (manager|specialist|associate|coordinator|analyst)|coordinator)\b/i],
];

/** One entry per company and title, newest first, no more than `days` old. */
export function pick(jobs, { now = Date.now(), days = 7 } = {}) {
  const found = new Map();
  for (const job of jobs) {
    if (!job.postedAt || job.postedAt < now - days * 864e5 || job.postedAt > now + 864e5) continue;
    if (!isRemote(job) || SKIPPED.has(`${job.system} ${job.board}`) || NOT_A_JOB.test(job.title) || !LATIN.test(job.title) || !/^https:\/\//.test(job.jobUrl)) continue;
    const key = `${job.system} ${job.board} ${job.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()}`, first = found.get(key);
    if (!first) { found.set(key, { ...job, countries: [...job.countries] }); continue; }
    for (const c of job.countries) if (!first.countries.includes(c)) first.countries.push(c);
    if (job.postedAt > first.postedAt) Object.assign(first, { postedAt: job.postedAt, jobUrl: job.jobUrl });
  }
  return [...found.values()].sort((a, b) => b.postedAt - a.postedAt);
}

/** The newest jobs of a page, with room for many companies. */
export function newest(jobs, most, perCompany = 3) {
  const count = new Map(), out = [];
  for (const job of jobs) {
    const k = `${job.system} ${job.board}`, n = count.get(k) ?? 0;
    if (n >= perCompany) continue;
    count.set(k, n + 1); out.push(job);
    if (out.length === most) break;
  }
  return out;
}

export const byRole = jobs => ROLES.map(([slug, name, re]) => ({ slug, name, jobs: jobs.filter(j => re.test(j.title)) }));
export function byCountry(jobs, atLeast = 15) {
  const all = new Map();
  for (const j of jobs) for (const c of j.countries) { if (!all.has(c)) all.set(c, []); all.get(c).push(j); }
  return [...all].filter(([, l]) => l.length >= atLeast).map(([code, l]) => ({ slug: countryName(code).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name: countryName(code), jobs: l })).sort((a, b) => b.jobs.length - a.jobs.length);
}

const SIGN = { USD: '$', EUR: '€', GBP: '£', CAD: 'CA$', AUD: 'A$', INR: '₹' };
export function pay(job) {
  const { salaryMin: a, salaryMax: b, salaryCurrency: c, salaryPeriod: p } = job;
  // A number without a period can be anything, from an hour's pay to a placeholder.
  if ((a == null && b == null) || !p) return '';
  const money = n => { const t = n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '')}M` : n >= 10000 ? `${Math.round(n / 1000)}k` : n.toLocaleString('en', { maximumFractionDigits: 2 }); return SIGN[c] ? SIGN[c] + t : `${t}${c ? ` ${c}` : ''}`; };
  const range = a != null && b != null && a !== b ? `${money(a)}–${money(b)}` : a != null ? (b == null ? `from ${money(a)}` : money(a)) : `up to ${money(b)}`;
  return `${range} ${p === 'hour' ? 'an' : 'a'} ${p}`;
}
export function place(job) {
  const names = job.countries.map(countryName);
  return !names.length ? 'Remote' : names.length > 3 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
}
