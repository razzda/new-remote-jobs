import test from 'node:test';
import assert from 'node:assert/strict';
import { pay, pick, newest, byRole, place } from '../src/pick.js';
import { makePages } from '../src/build.js';

const now = Date.parse('2026-12-25T04:00:00Z');
const job = (o = {}) => ({ postedAt: now - 864e5, system: 'ashby', board: 'acme', jobId: '1', company: 'Acme', title: 'Data Analyst', location: 'Remote', locations: ['Remote'], countries: ['US'], workplace: 'remote', salaryMin: null, salaryMax: null, salaryCurrency: null, salaryPeriod: null, jobUrl: 'https://jobs.ashbyhq.com/acme/1', ...o });

test('keeps new remote openings and joins the same job in several countries', () => {
  const jobs = pick([job(), job({ jobId: '2', system: 'lever', countries: ['CA'] }), job({ title: 'Old', postedAt: now - 9 * 864e5 }), job({ title: 'Office', workplace: 'on-site' }), job({ title: 'Join our talent community' }), job({ title: 'Repost', system: 'lever', board: 'jobgether' }), job({ title: 'Link', jobUrl: 'javascript:alert(1)' }), job({ title: 'データ' })], { now });
  assert.deepEqual(jobs.map(j => [j.title, j.countries]), [['Data Analyst', ['US', 'CA']]]);
});
test('no company fills a page', () => {
  const many = Array.from({ length: 9 }, (_, i) => job({ title: `Job ${i}` }));
  assert.equal(newest([...many, job({ company: 'Other' })], 60, 3).length, 4);
});
test('puts titles under the right job', () => {
  const roles = t => byRole([job({ title: t })]).filter(r => r.jobs.length).map(r => r.slug);
  assert.deepEqual(roles('Senior Data Analyst'), ['data-analyst']);
  assert.deepEqual(roles('Staff Software Engineer, Payments'), ['software-engineer']);
  assert.deepEqual(roles('Senior Product Designer'), ['designer']);
  assert.deepEqual(roles('Product Marketing Manager'), ['marketing']);
  assert.deepEqual(roles('Security Officer'), []);
});
test('writes pay and places', () => {
  assert.equal(pay(job({ salaryMin: 120000, salaryMax: 150000, salaryCurrency: 'USD', salaryPeriod: 'year' })), '$120k–$150k a year');
  assert.equal(pay(job({ salaryMin: 22.5, salaryCurrency: 'USD', salaryPeriod: 'hour' })), 'from $22.5 an hour');
  assert.equal(pay(job({ salaryMin: 3e6, salaryMax: 4.25e6, salaryCurrency: 'INR', salaryPeriod: 'year' })), '₹3M–₹4.3M a year');
  assert.equal(pay(job({ salaryMin: 1, salaryCurrency: 'INR' })), '');
  assert.equal(place(job({ countries: ['US', 'CA', 'DE', 'FR'] })), 'United States, Canada +2');
});
test('text from a job board cannot break out of the pages', () => {
  const all = Array.from({ length: 8 }, (_, i) => job({ board: `b${i}`, title: `Data Analyst ${i} | [x](https://evil.example) <script>alert(1)</script>`, company: `"><img src=x> @someone ${i}` }));
  const { files } = makePages(all, { base: 'https://razzda.github.io/new-remote-jobs/', builtAt: now }), text = Object.fromEntries(files);
  assert.ok(text['site/jobs/data-analyst.html'] && text['site/sitemap.xml'].includes('jobs/data-analyst.html'));
  for (const [f, t] of files) assert.ok(!t.includes('<script') && !t.includes('<img') && !t.includes('](https://evil') && !t.includes('@someone') || f.endsWith('.html') && !t.includes('<script') && !t.includes('<img'), f);
});
