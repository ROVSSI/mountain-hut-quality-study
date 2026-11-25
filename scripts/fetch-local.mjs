// Saves the result of a local SonarQube analysis (Community Build, http://localhost:9000) as a snapshot,
// in the same shape as fetch-cloud.mjs.
// Usage: SONAR_TOKEN=... node scripts/fetch-local.mjs <projectKey> <snapshot-name> <revision>
import { writeFile } from 'node:fs/promises';

const [project, name, revision] = process.argv.slice(2);
const API = 'http://localhost:9000/api';
const auth = { Authorization: `Basic ${Buffer.from(`${process.env.SONAR_TOKEN}:`).toString('base64')}` };
const METRICS = [
  'ncloc', 'code_smells', 'sqale_index', 'sqale_debt_ratio', 'sqale_rating',
  'bugs', 'reliability_rating', 'vulnerabilities', 'security_rating', 'security_hotspots',
  'duplicated_lines_density', 'duplicated_blocks', 'coverage', 'cognitive_complexity', 'complexity',
];

const get = async (path, params) => {
  const res = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, { headers: auth });
  if (!res.ok) throw new Error(`${res.status} on ${path}`);
  return res.json();
};

const version = await (await fetch(`${API}/server/version`)).text();
const measures = (await get('measures/component', { component: project, metricKeys: METRICS.join(',') })).component.measures;
const analysis = { revision };
for (const m of measures) analysis[m.metric] = Number(m.value);

const issues = [];
for (let p = 1; ; p++) {
  const page = await get('issues/search', { componentKeys: project, issueStatuses: 'OPEN,CONFIRMED', ps: 500, p });
  issues.push(...page.issues.map((i) => ({
    key: i.key, rule: i.rule, type: i.type, severity: i.severity, impacts: i.impacts,
    file: i.component.replace(`${project}:`, ''), line: i.line ?? null,
    message: i.message, effort: i.effort ?? null, tags: i.tags,
  })));
  if (issues.length >= page.paging.total) break;
}
const hotspots = (await get('hotspots/search', { project, ps: 500 })).hotspots
  .map((h) => ({ key: h.key, rule: h.ruleKey, status: h.status, probability: h.vulnerabilityProbability,
    file: h.component.replace(`${project}:`, ''), line: h.line ?? null, message: h.message }));

const snapshot = { name, source: `SonarQube Community Build ${version} (local)`, fetchedAt: new Date().toISOString(),
  analysis, issues, hotspots };
await writeFile(new URL(`../data/snapshots/${name}.json`, import.meta.url), JSON.stringify(snapshot, null, 2) + '\n');
console.log(`snapshot ${name}: ${issues.length} issues, ${hotspots.length} hotspots`);
