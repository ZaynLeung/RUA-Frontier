'use strict';
// Node 22+ and a local Chromium browser. No npm dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {once} = require('node:events');
const {setTimeout: delay} = require('node:timers/promises');

async function main() {
  const binary = process.argv[2];
  if (!binary) throw new Error('Pass the path to a local Chrome, Edge, or Chromium executable.');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rua-chromium-'));
  const chrome = spawn(binary, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--disable-background-networking', '--no-first-run', 'about:blank'], {stdio:'ignore'});
  let ws;
  const closed = once(chrome, 'close').catch(() => []);
  try {
    const portFile = path.join(dir, 'DevToolsActivePort');
    for (let i = 0; i < 80 && !fs.existsSync(portFile); i++) await delay(100);
    const port = fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0];
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    ws = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, {once:true}); ws.addEventListener('error', reject, {once:true}); });
    let id = 0;
    const pending = new Map();
    ws.addEventListener('message', event => {
      const msg = JSON.parse(event.data);
      if (!pending.has(msg.id)) return;
      const done = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) done.reject(new Error(msg.error.message)); else done.resolve(msg.result);
    });
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const key = ++id;
      pending.set(key, {resolve, reject}); ws.send(JSON.stringify({id:key, method, params}));
    });
    const evalPage = async expression => {
      const result = await call('Runtime.evaluate', {expression, returnByValue:true});
      assert(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    await call('Page.navigate', {url:process.argv[3] || pathToFileURL(path.join(__dirname, 'index.html')).href});
    let ready = false;
    for (let i = 0; i < 100 && !ready; i++) {
      await delay(100);
      ready = await evalPage("Boolean(document.querySelector('#research-list time'))");
    }
    assert(ready, 'Research did not load');
    const result = await evalPage(`(() => {
      const $ = id => document.getElementById(id);
      const rows = id => $(id).querySelectorAll('li');
      const set = (id, value, type = 'change') => { $(id).value = value; $(id).dispatchEvent(new Event(type)); };
      const totalResearch = rows('research-list').length;
      const topNew = rows('research-list')[0].querySelector('time').dateTime;
      set('research-order', 'old');
      const topOld = rows('research-list')[0].querySelector('time').dateTime;
      set('research-query', 'OpenRUA', 'input');
      const matches = Array.from(rows('research-list')).some(row => row.querySelector('h3')?.textContent === 'OpenRUA');
      set('research-query', 'no-such-paper', 'input');
      const empty = !!$('research-list').querySelector('.empty');
      set('research-query', '', 'input');
      const cycle = $('nodes').querySelectorAll('button');
      cycle[3].click();
      const selected = cycle[3].getAttribute('aria-pressed') === 'true' && $('stage-detail').textContent.includes('任务真的推进了吗');
      const totalJobs = rows('job-list').length;
      set('job-status', 'unlisted');
      const unlisted = Array.from(rows('job-list')).every(row => row.textContent.includes('原链接不再公开')) && rows('job-list').length;
      set('job-status', 'open'); set('company', 'FieldAI'); set('job-query', 'VLM', 'input');
      const jobMatch = Array.from(rows('job-list')).some(row => row.textContent.includes('Mission Autonomy'));
      return {totalResearch, topNew, topOld, matches, empty, selected, totalJobs, unlisted, jobMatch, snapshotLink: $('snapshot-link').getAttribute('href')};
    })()`);
    assert(result.totalResearch >= 30 && result.topOld < result.topNew && result.matches && result.empty && result.selected);
    assert(result.totalJobs >= 11 && result.unlisted >= 2 && result.jobMatch && result.snapshotLink.includes('/snapshots/'));
    await call('Emulation.setDeviceMetricsOverride', {width:390, height:844, deviceScaleFactor:1, mobile:true});
    await delay(100);
    assert(await evalPage('document.documentElement.scrollWidth <= innerWidth'), 'Horizontal overflow on a 390 px viewport');
    console.log('Browser passed: search, sorting, empty state, loop interaction, source links, jobs filters and mobile layout.');
  } finally {
    ws?.close();
    chrome.kill();
    await Promise.race([closed, delay(1500)]);
    try { fs.rmSync(dir, {recursive:true, force:true, maxRetries:3, retryDelay:100}); } catch { /* Windows may retain transient browser handles. */ }
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
