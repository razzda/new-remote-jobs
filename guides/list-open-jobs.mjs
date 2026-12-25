// List a company's open jobs. Run: node list-open-jobs.mjs greenhouse gitlab
const boards = {
  greenhouse: {
    url: name => `https://boards-api.greenhouse.io/v1/boards/${name}/jobs`,
    read: data => data.jobs.map(j => ({ title: j.title, place: j.location?.name, posted: j.first_published, url: j.absolute_url })),
  },
  lever: {
    url: name => `https://api.lever.co/v0/postings/${name}?mode=json`,
    read: data => data.map(j => ({ title: j.text, place: j.categories?.location, posted: new Date(j.createdAt).toISOString(), url: j.hostedUrl })),
  },
  ashby: {
    url: name => `https://api.ashbyhq.com/posting-api/job-board/${name}?includeCompensation=true`,
    read: data => data.jobs.map(j => ({ title: j.title, place: j.location, posted: j.publishedAt, url: j.jobUrl })),
  },
};

const [system, name] = process.argv.slice(2);
const board = boards[system];
if (!board || !name) throw new Error('Usage: node list-open-jobs.mjs greenhouse|lever|ashby company');
const answer = await fetch(board.url(encodeURIComponent(name)));
if (!answer.ok) throw new Error(`${name} on ${system}: HTTP ${answer.status}`);
console.table(board.read(await answer.json()));
