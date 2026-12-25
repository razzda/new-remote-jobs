import { gzipSync, createGunzip } from 'node:zlib';
import { Readable } from 'node:stream';
import { createInterface } from 'node:readline';

// The order of the fields in one line of the job list. The tools that read the list use the same order.
export const SYSTEMS = ['greenhouse', 'ashby', 'lever', 'recruitee', 'teamtailor', 'breezy'];
const PLACES_OF_WORK = [null, 'remote', 'hybrid', 'on-site'], TYPES = [null, 'full-time', 'part-time', 'full-time or part-time', 'contract', 'temporary', 'internship'], PERIODS = [null, 'hour', 'day', 'week', 'month', 'year'];
const code = (list, v) => Math.max(0, list.indexOf(v ?? null));

export const pack = j => JSON.stringify([j.postedAt ?? 0, SYSTEMS.indexOf(j.system), j.board, j.jobId, j.company, j.title, j.department ?? 0, j.location ?? 0, j.locations.length === 1 && j.locations[0] === j.location ? 0 : j.locations, j.countries.join(' '), code(PLACES_OF_WORK, j.workplace), code(TYPES, j.employmentType), j.salaryMin ?? 0, j.salaryMax ?? 0, j.salaryCurrency ?? 0, code(PERIODS, j.salaryPeriod), j.jobUrl, j.applyUrl === j.jobUrl ? 0 : j.applyUrl ?? 0]);
export function unpack(line) {
  const [postedAt, system, board, jobId, company, title, department, location, locations, countries, workplace, employmentType, salaryMin, salaryMax, salaryCurrency, salaryPeriod, jobUrl, applyUrl] = JSON.parse(line);
  return { postedAt: postedAt || null, system: SYSTEMS[system], board, jobId, company, title, department: department || null, location: location || null, locations: locations || (location ? [location] : []), countries: countries ? countries.split(' ') : [], workplace: PLACES_OF_WORK[workplace], employmentType: TYPES[employmentType], salaryMin: salaryMin || null, salaryMax: salaryMax || null, salaryCurrency: salaryCurrency || null, salaryPeriod: PERIODS[salaryPeriod], jobUrl, applyUrl: applyUrl || jobUrl };
}

export const AGES = [2, 7, 30, 90, null];
/** Sorts packed lines, newest first, into one compressed file per age. Lines are [time, text]. */
export function makeFiles(lines, now = Date.now()) {
  lines.sort((a, b) => b[0] - a[0]);
  const files = []; let from = 0;
  for (const days of AGES) {
    let to = lines.length;
    if (days != null) { const since = now - days * 864e5; to = from; while (to < lines.length && lines[to][0] >= since) to++; }
    files.push({ days, jobs: to - from, data: gzipSync(lines.slice(from, to).map(l => l[1]).join('\n'), { level: 6 }) });
    from = to;
  }
  return files;
}
export async function* readLines(data) {
  for await (const line of createInterface({ input: Readable.from([data]).pipe(createGunzip()), crlfDelay: Infinity })) if (line) yield line;
}
