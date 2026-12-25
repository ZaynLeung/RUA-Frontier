#!/usr/bin/env node
'use strict';

// Build the browser data from the archive's Markdown tables (no dependencies).
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const researchDoc = 'research/notes.md';
const indexDoc = 'careers/README.md';
const snapshotDir = 'careers/snapshots';
const outputDoc = 'knowledge-network/data.js';

// Future snapshots may use the optional “其他状态：无法确认在招／人才库”
// section with the same headers as the open section. Its status evidence must
// name one of those two policy states; don't include these rows in the duties table.
const headings = {
  foundation: /^2\. 概念谱系（不是术语的首发史）$/,
  project: /^3\. 代表性 RUA、框架和评测$/,
  index: /^核验快照$/,
  open: /^在招样本：来源和状态$/,
  details: /^在招样本：职责与要求$/,
  unlisted: /^原链接不可用：保留作复查线索，不计入在招$/,
  other: /^其他状态：无法确认在招／人才库$/,
};
const columns = {
  foundation: ['首发／类型', '项目、发布机构与具名作者', '贡献／与 RUA 的关系', '一手来源、可信度与限制'],
  project: ['首发日期／类型', '项目、发布机构与具名作者', '接口、决策与反馈', '一手来源、可信度与查证限制'],
  index: ['快照时间（Asia/Shanghai）', '抽样范围'],
  open: ['公开岗位 ID', '发布机构／人员', '官方岗位页', '地点／雇佣方式', '岗位发布日期（源时区）', '可信度／状态依据'],
  details: ['公开发布 ID', '团队／分类', '职责要点', '明列要求', '优先／加分', '公开薪酬（USD／年）'],
  unlisted: ['公开岗位 ID', '关联机构／人员', '原链接（线索标题）', '岗位发布日期', '核验结果'],
};
const statuses = new Map([
  ['可确认公开在招', 'open'], ['原链接不再公开', 'unlisted'],
  ['无法确认在招', 'unknown'], ['人才库／常设征集', 'pool'],
]);

function fail(at, message) {
  throw new Error(`${at}: ${message}`);
}

function read(doc) {
  return fs.readFileSync(path.join(root, doc), 'utf8').replace(/^\uFEFF/, '')
    .split(/\r?\n/).map((text, i) => ({ text, at: `${doc}:${i + 1}` }));
}

// The archive uses pipe tables with explicit outer pipes. Don't split escaped
// pipes, code spans or inline links; their simple inline dialect is shared below.
function tokens(text) {
  return text.matchAll(/\\[!"#$%&'()*+,\-./:;<=>?@[\]\\^_`{|}~]|(`+)(?!`)([\s\S]+?)(?<!`)\1(?!`)|(?<!!)\[([^\[\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\|/gu);
}

function pipePositions(text) {
  return [...tokens(text)].filter(token => token[0] === '|').map(token => token.index);
}

function cells(line) {
  const text = line.text.trim();
  const pipes = pipePositions(text);
  if (pipes[0] !== 0 || pipes.at(-1) !== text.length - 1 || pipes.length < 2) {
    fail(line.at, '表格行必须以未转义的 | 开头和结尾');
  }
  return pipes.slice(1).map((end, i) => text.slice(pipes[i] + 1, end).trim());
}

function plain(text) {
  // Protect literal code and escapes from emphasis removal.
  const literals = [];
  const stash = value => `\u0000${literals.push(value) - 1}\u0000`;
  let value = '';
  let i = 0;
  for (const token of tokens(text)) {
    value += text.slice(i, token.index);
    if (token[1]) value += stash(token[2].trim());
    else if (token[3] !== undefined) value += plain(token[3]);
    else if (token[0].startsWith('\\')) value += stash(token[0][1]);
    else value += token[0];
    i = token.index + token[0].length;
  }
  return (value + text.slice(i))
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<(https?:\/\/[^>\s]+)>/g, '$1')
    .replace(/(\*{1,3})(?=\S)([^*\n]+?)(?<=\S)\1/g, '$2')
    .replace(/(?<![\p{L}\p{N}_])(_{1,3})(?=\S)([^_\n]+?)(?<=\S)\1(?![\p{L}\p{N}_])/gu, '$2')
    .replace(/~~(?=\S)(.+?)(?<=\S)~~/g, '$1')
    .replace(/\u0000(\d+)\u0000/g, (_, n) => literals[Number(n)])
    .trim();
}

function links(text) {
  return [...tokens(text)].filter(token => token[3] !== undefined)
    .map(token => ({ title: plain(token[3]), href: token[4] }));
}

function source(link, at) {
  if (link?.title && /^https?:\/\//i.test(link.href)) {
    try { new URL(link.href); return link.href; } catch { /* invalid URL */ }
  }
  fail(at, '须提供有效的 HTTP(S) 来源链接：[标题](URL)');
}

function section(lines, key, optional = false) {
  const indices = lines.flatMap((line, i) =>
    headings[key].test(/^## +(.*?)\s*$/.exec(line.text)?.[1] ?? '') ? [i] : []);
  if (!indices.length && optional) return null;
  if (indices.length !== 1) fail(lines[0].at, `须恰好有一个匹配 ${headings[key]} 的二级标题，找到 ${indices.length} 个`);
  const start = indices[0];
  const end = lines.findIndex((line, i) => i > start && /^#{1,2}\s/.test(line.text));
  return { heading: lines[start], body: lines.slice(start + 1, end < 0 ? undefined : end) };
}

function table(part, key) {
  const expected = columns[key] ?? columns.open;
  const blocks = [];
  let block = [];
  for (const line of part.body) {
    if (line.text.trim()) block.push(line);
    else if (block.length) { blocks.push(block); block = []; }
  }
  if (block.length) blocks.push(block);
  const candidates = blocks.filter(group => group.some(looksLikeTable));
  if (candidates.length !== 1) fail(part.heading.at, `须恰好有一个表格块，找到 ${candidates.length} 个；表格前后应空一行`);
  const [header, divider, ...data] = candidates[0];
  const actual = cells(header);
  if (actual.length !== expected.length || actual.some((name, i) => name !== expected[i])) {
    fail(header.at, `表头须为：${expected.join(' | ')}`);
  }
  if (!divider) fail(header.at, '缺少表格分隔行');
  const separators = cells(divider);
  if (separators.length !== expected.length || !separators.every(cell => /^:?-{3,}:?$/.test(cell))) {
    fail(divider.at, '分隔行列数或格式不符');
  }
  if (!data.length) fail(header.at, '表格没有数据行；无记录的可选章节请省略');
  return data.map(line => {
    const values = cells(line);
    if (values.length !== expected.length) fail(line.at, `应有 ${expected.length} 列，实际 ${values.length} 列`);
    if (values.some(cell => !plain(cell))) fail(line.at, '有空字段；缺失信息请明确标注');
    return { at: line.at, values };
  });
}

function looksLikeTable(line) {
  const text = line.text.trim();
  // The first/last pipe catches malformed one-cell rows too; multiple internal
  // pipes detect a row whose delimiters were both accidentally dropped.
  return text.startsWith('|') || text.endsWith('|') || pipePositions(text).length >= 2;
}

function checkDate(date, at) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date) fail(at, `无效日期：${date}`);
  return date;
}

function researchData() {
  const lines = read(researchDoc);
  return ['foundation', 'project'].flatMap(kind => table(section(lines, kind), kind).map(({ at, values }) => {
    const [stamp, identity, contribution, citation] = values;
    const date = /^\d{4}(?:-\d{2}){0,2}(?=[／（])/.exec(stamp)?.[0];
    if (!date) fail(at, '研究日期须为 YYYY、YYYY-MM 或 YYYY-MM-DD，随后是／或（');
    checkDate(date.length === 4 ? `${date}-01-01` : date.length === 7 ? `${date}-01` : date, at);
    const full = plain(identity);
    const split = full.indexOf('；');
    const title = split > 0 ? full.slice(0, split).trim() : '';
    const meta = split > 0 ? full.slice(split + 1).trim() : '';
    if (!title || !meta) fail(at, '项目列须为「项目；机构及作者」');
    const evidence = / · ([ABC])；(.+)$/u.exec(plain(citation));
    if (!evidence) fail(at, '来源列须含「 · A/B/C；限制说明」');
    return { date, stamp: plain(stamp), kind, title, meta, description: plain(contribution), confidence: evidence[1],
      source: source(links(citation)[0], at), doc: researchDoc, note: evidence[2] };
  }));
}

function snapshotStamp(file, at) {
  const stamp = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3])([0-5]\d)([0-5]\d)\+0800\.md$/.exec(file);
  if (!stamp) fail(at, '快照文件名须为 YYYY-MM-DDTHHMMSS+0800.md');
  const date = checkDate(stamp[1], at);
  const time = stamp.slice(2).join(':');
  return { date, label: `${date} ${time} +08:00`, iso: `${date}T${time}+08:00` };
}

function jobId(text, at) {
  const id = plain(text);
  if (!/^[\w.-]+:[\w.-]+:[\w.-]+$/.test(id)) fail(at, `岗位 ID 须为「ATS:雇主板块:公开发布 ID」：${id}`);
  return id;
}

function jobData(doc, stamp) {
  const lines = read(doc);
  if (lines[0].text !== `# 招聘核验快照 · ${stamp.date}`) fail(lines[0].at, '快照标题中的日期与文件名不符');
  const version = lines.filter(line => /^- 快照版本时间：/.test(line.text));
  if (version.length !== 1 || !version[0].text.startsWith(`- 快照版本时间：\`${stamp.iso}\`；`)) {
    fail(version[0]?.at ?? doc, `须记录与文件名一致的版本时间：${stamp.iso}`);
  }
  const parts = Object.fromEntries(['open', 'details', 'unlisted', 'other'].map(key => [key, section(lines, key, true)]));
  const sections = new Set(Object.values(parts).filter(Boolean).flatMap(part => part.body));
  for (const line of lines) {
    if (looksLikeTable(line) && !sections.has(line)) fail(line.at, '此表格不在受支持的快照章节内');
  }
  const jobs = new Map();
  const shortIds = new Map();
  for (const key of ['open', 'unlisted', 'other']) {
    if (!parts[key]) continue;
    for (const { at, values } of table(parts[key], key)) {
      const [idText, employer, listing, placeOrPosted, postedOrEvidence, evidenceText] = values;
      const id = jobId(idText, at);
      if (jobs.has(id)) fail(at, `同一快照内岗位 ID 重复：${id}`);
      const companyField = plain(employer);
      const company = companyField.split('／')[0].trim();
      if (!company || !companyField.slice(company.length).trim().startsWith('／') || !companyField.split('／')[1]?.trim()) {
        fail(at, '发布机构／人员列须同时标明机构和人员（如「未披露」）');
      }
      const listingLinks = links(listing);
      if (listingLinks.length !== 1 || plain(listing) !== listingLinks[0].title) fail(at, '岗位页列须为单一标题链接');
      const [link] = listingLinks;
      const evidence = /^([ABC])\s*·\s*([^：:]+)[：:]\s*(.+)$/.exec(plain(evidenceText ?? postedOrEvidence));
      const status = statuses.get(evidence?.[2].trim());
      if (!evidence || !status) fail(at, '状态须为「A/B/C · 政策状态：核验证据」');
      if ((key === 'other' && status !== 'unknown' && status !== 'pool') || (key !== 'other' && key !== status)) {
        fail(at, `状态 ${status} 不属于当前章节`);
      }
      const job = {
        id, company, publisher: companyField.slice(companyField.indexOf('／') + 1).trim(), title: link.title, status, source: source(link, at),
        posted: plain(evidenceText ? postedOrEvidence : placeOrPosted),
        location: evidenceText ? plain(placeOrPosted) : '未核验',
        confidence: evidence[1], stateNote: plain(evidenceText ?? postedOrEvidence).replace(/^[ABC]\s*·\s*/, ''),
        summary: status === 'pool' ? '非具体岗位' : '未核验职责',
        requirements: status === 'pool' ? '非具体岗位' : '未核验要求',
        category: status === 'pool' ? '人才库／常设征集' : '未归类', doc,
      };
      jobs.set(id, job);
      const shortId = id.split(':').at(-1);
      shortIds.set(shortId, [...(shortIds.get(shortId) ?? []), id]);
    }
  }
  if (!jobs.size) fail(doc, '快照中未找到岗位或其他状态记录');

  const details = new Set();
  for (const { at, values } of parts.details ? table(parts.details, 'details') : []) {
    const [idText, classification, summary, requirements, preferred] = values.map(plain);
    const matches = idText.includes(':') ? (jobs.has(idText) ? [idText] : []) : (shortIds.get(idText) ?? []);
    if (matches.length !== 1) fail(at, `职责表 ID 没有唯一匹配：${idText}；短 ID 冲突时用完整 ID`);
    const [id] = matches;
    if (details.has(id)) fail(at, `职责表岗位 ID 重复：${id}`);
    const job = jobs.get(id);
    if (job.status !== 'open') fail(at, `职责表仅收录在招岗位：${id}`);
    const split = classification.indexOf('；');
    const category = classification.slice(split + 1).trim();
    if (split <= 0 || !category) fail(at, '团队／分类列须为「团队；本库分类」');
    Object.assign(job, { category, summary, requirements: `${requirements}；优先／加分：${preferred}` });
    details.add(id);
  }
  const output = [...jobs.values()];
  const open = output.filter(job => job.status === 'open');
  if (details.size !== open.length) {
    fail(doc, `在招表 ${open.length} 条、职责表 ${details.size} 条；缺少职责：${open.filter(job => !details.has(job.id)).map(job => job.id).join('、')}`);
  }
  const firstBatch = lines.filter(line => /^- 首批样本：/.test(line.text));
  if (firstBatch.length) {
    const count = /^(\d+) 家公司，(\d+) 条可确认公开在招的岗位发布，另 (\d+) 条原链接不可用的线索/u
      .exec(plain(firstBatch[0].text.replace(/^- 首批样本：/, '')));
    const expected = [new Set(open.map(job => job.company)).size, open.length, output.filter(job => job.status === 'unlisted').length];
    if (firstBatch.length !== 1 || !count || count.slice(1).some((value, i) => Number(value) !== expected[i])) {
      fail(firstBatch[0].at, `首批声明计数与表格不符：${expected[0]} 家在招公司、${expected[1]} 条在招、${expected[2]} 条原链接不可用`);
    }
  }
  return output;
}

function snapshotsData() {
  const files = new Set(fs.readdirSync(path.join(root, snapshotDir), { withFileTypes: true })
    .filter(entry => /\.md$/i.test(entry.name)).map(entry => {
      if (!entry.isFile()) fail(`${snapshotDir}/${entry.name}`, '快照必须是普通 Markdown 文件');
      return entry.name;
    }));
  const index = table(section(read(indexDoc), 'index'), 'index');
  const indexed = new Set();
  const snapshots = index.map(({ at, values: [navigation] }) => {
    const refs = links(navigation);
    const file = /^snapshots\/([^\/\\]+\.md)$/.exec(refs[0]?.href ?? '')?.[1];
    if (refs.length !== 1 || !file || plain(navigation) !== refs[0].title) {
      fail(at, '快照导航须是单一相对链接：[日期 时:分:秒 +08:00](snapshots/文件名.md)');
    }
    if (indexed.has(file)) fail(at, `快照导航重复：${file}`);
    if (!files.has(file)) fail(at, `导航指向不存在的快照：${file}`);
    indexed.add(file);
    const stamp = snapshotStamp(file, at);
    if (refs[0].title !== stamp.label) fail(at, `快照显示时间与文件名不符，应为 ${stamp.label}`);
    return { ...stamp, doc: `${snapshotDir}/${file}` };
  });
  const unindexed = [...files].filter(file => !indexed.has(file)).sort();
  if (unindexed.length) fail(indexDoc, `快照导航未覆盖文件：${unindexed.join('、')}`);
  return snapshots.map(stamp => ({ date: stamp.date, label: stamp.label, doc: stamp.doc, jobs: jobData(stamp.doc, stamp) }));
}

function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    fail('参数', '用法：node knowledge-network/build-data.cjs [--check]');
  }
  const research = researchData();
  const snapshots = snapshotsData();
  const json = JSON.stringify({ research, snapshots }, null, 2)
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const generated = `// 由 build-data.cjs 根据 Markdown 生成；请勿手改。\nglobalThis.RUA_DATA = ${json};\n`;
  const output = path.join(root, outputDoc);
  if (args[0] === '--check') {
    if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8').replace(/\r\n/g, '\n') !== generated) {
      fail(outputDoc, '生成数据已过期或缺失；请运行 node knowledge-network/build-data.cjs');
    }
  } else {
    fs.writeFileSync(output, generated, 'utf8');
  }
  console.log(`${args[0] ? '检查通过' : '已生成'}：${research.length} 条研究记录，${snapshots.length} 份快照，${snapshots.reduce((n, snap) => n + snap.jobs.length, 0)} 条岗位观察`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
