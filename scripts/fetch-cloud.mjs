// Saves what SonarQube Cloud knows about the qa branch of the team project:
//   data/cloud-history.json   every analysis with its metrics
//   data/snapshots/<name>.json the metrics of one analysis and the open issues (only for the latest analysis,
//                              because the API gives the issues as they are now)
// Usage: node scripts/fetch-cloud.mjs [snapshot-name]
// The project is public, so no token is needed.
import { writeFile } from 'node:fs/promises';

const API = 'https://sonarcloud.io/api';
const PROJECT = 'SteAlve_SE2-project-team16-mountain-hut';
const BRANCH = 'qa';
const METRICS = [
  'ncloc', 'code_smells', 'sqale_index', 'sqale_debt_ratio', 'sqale_rating',
  'bugs', 'reliability_rating', 'vulnerabilities', 'security_rating', 'security_hotspots',
  'duplicated_lines_density', 'duplicated_blocks', 'coverage', 'cognitive_complexity', 'complexity',
];

const get = async (path, params) => {
  const url = `${API}/${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} on ${url}`);
  return res.json();
};

const analyses = (await get('project_analyses/search', { project: PROJECT, branch: BRANCH, ps: 500 })).analyses;
const history = (await get('measures/search_history', {
  component: PROJECT, branch: BRANCH, metrics: METRICS.join(','), ps: 1000,
})).measures;

const rows = analyses.map((a) => {
  const row = { date: a.date, revision: a.revision, events: a.events.map((e) => `${e.category}: ${e.name}`) };
  for (const m of history) {
    const point = m.history.find((h) => h.date === a.date);
    row[m.metric] = point?.value === undefined ? null : Number(point.value);
  }
  return row;
}).reverse();

await writeFile(new URL('../data/cloud-history.json', import.meta.url), JSON.stringify(rows, null, 2) + '\n');
console.log(`${rows.length} analyses saved`);

const name = process.argv[2];
if (name) {
  const issues = [];
  for (let p = 1; ; p++) {
    const page = await get('issues/search', {
      componentKeys: PROJECT, branch: BRANCH, issueStatuses: 'OPEN,CONFIRMED', ps: 500, p,
    });
    issues.push(...page.issues.map((i) => ({
      key: i.key, rule: i.rule, type: i.type, severity: i.severity,
      impacts: i.impacts, file: i.component.replace(`${PROJECT}:`, ''), line: i.line ?? null,
      message: i.message, effort: i.effort ?? null, tags: i.tags,
    })));
    if (issues.length >= page.paging.total) break;
  }
  const hotspots = (await get('hotspots/search', { projectKey: PROJECT, branch: BRANCH, ps: 500 })).hotspots
    .map((h) => ({ key: h.key, rule: h.ruleKey, status: h.status, probability: h.vulnerabilityProbability,
      file: h.component.replace(`${PROJECT}:`, ''), line: h.line ?? null, message: h.message }));
  const snapshot = { name, source: 'SonarQube Cloud', fetchedAt: new Date().toISOString(),
    analysis: rows.at(-1), issues, hotspots };
  await writeFile(new URL(`../data/snapshots/${name}.json`, import.meta.url), JSON.stringify(snapshot, null, 2) + '\n');
  console.log(`snapshot ${name}: ${issues.length} issues, ${hotspots.length} hotspots`);
}
