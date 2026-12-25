'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(file, 'utf8');
for (const file of ['app.js', 'data.js', 'build-data.cjs']) execFileSync(process.execPath, ['--check', path.join(__dirname, file)], {stdio:'inherit'});
execFileSync(process.execPath, [path.join(__dirname, 'build-data.cjs'), '--check'], {cwd:root, stdio:'inherit'});
const sandbox = {};
vm.runInNewContext(read(path.join(__dirname, 'data.js')), sandbox, {timeout:1000});
const {research, snapshots} = sandbox.RUA_DATA;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const required = (item, fields) => fields.forEach(key => assert(typeof item[key] === 'string' && item[key].trim(), `Empty ${key}: ${item.id ?? item.title ?? item.doc}`));
const fileExists = relative => {
  const file = path.resolve(root, decodeURI(relative.split('#')[0]));
  assert(file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile(), `Missing local target: ${relative}`);
};
const source = value => assert.equal(new URL(value).protocol, 'https:');
assert(research.length && snapshots.length);
for (const item of research) {
  required(item, ['date', 'stamp', 'kind', 'title', 'meta', 'description', 'confidence', 'source', 'doc', 'note']);
  assert(/^\d{4}(?:-\d{2}){0,2}$/.test(item.date) && ['foundation', 'project'].includes(item.kind) && /^[ABC]$/.test(item.confidence));
  fileExists(item.doc); source(item.source);
}
for (const snapshot of snapshots) {
  required(snapshot, ['date', 'label', 'doc']);
  assert(isoDate.test(snapshot.date) && snapshot.jobs.length);
  fileExists(snapshot.doc);
  const seen = new Set();
  for (const job of snapshot.jobs) {
    required(job, ['id', 'company', 'publisher', 'title', 'status', 'source', 'posted', 'location', 'confidence', 'stateNote', 'summary', 'requirements', 'category']);
    assert(!seen.has(job.id), `Duplicate job: ${job.id}`); seen.add(job.id);
    assert(['open', 'unlisted', 'unknown', 'pool'].includes(job.status) && /^[ABC]$/.test(job.confidence));
    source(job.source);
  }
}
for (const entry of ['README.md','AGENTS.md','CHANGELOG.md','docs','research','careers','.agents','knowledge-network']) {
  const base = path.join(root, entry);
  const files = fs.statSync(base).isDirectory() ? fs.readdirSync(base, {recursive:true}).map(f => path.join(base,f)) : [base];
  for (const file of files.filter(f => f.endsWith('.md') && fs.statSync(f).isFile())) {
    for (const [, target] of read(file).matchAll(/\]\(([^\s()]+)\)/g)) {
      if (/^(?:[a-z][a-z\d+.-]*:|#)/i.test(target)) continue;
      const destination = path.resolve(path.dirname(file), target.split('#')[0]);
      fileExists(path.relative(root, destination));
    }
  }
}
const page = read(path.join(__dirname, 'index.html'));
const app = read(path.join(__dirname, 'app.js'));
const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate element IDs');
for (const [, id] of app.matchAll(/byId\('([^']+)'\)/g)) assert(ids.includes(id), `Missing #${id}`);
for (const [, target] of page.matchAll(/data-doc="([^"]+)"/g)) fileExists(target);
for (const [, asset] of page.matchAll(/(?:href|src)="([a-z.-]+\.(?:js|css))"/g)) fileExists(`knowledge-network/${asset}`);
console.log(`Validated ${research.length} research records, ${snapshots.length} snapshots and static links.`);
