'use strict';

const DOC_ROOT = 'https://github.com/ZaynLeung/RUA-Frontier/blob/main/';
const byId = id => document.getElementById(id);
const stageData = [
  ['观察', '模型知道什么？', '从相机、本体和运行时读取观测。记录观测的时间、坐标系与可用性；旧图像或缓存状态不等于当前物理状态。'],
  ['决策', '谁决定下一步？', '智能体结合人类目标和任务进度，选择技能、写代码、发工具指令或给一个动作目标。可询问、回退、重试或停止。'],
  ['执行', '动作由谁落实？', '运行时与本体控制器负责落实请求和边界约束。高层智能体不替代运动规划、高频闭环或独立安全系统。'],
  ['反馈', '任务真的推进了吗？', '将新观测和运行结果返回智能体并判定成败。评测区分局部进展、任务全成功、超时与人工接管。'],
];
const routes = [
  ['前置路线', '技能选择', '从可复用技能库中选动作。接口较容易审计，但能力受技能覆盖限制。'],
  ['前置路线', '程序生成', '生成可复用的控制流程，程序可局部闭环；不等于模型每步重规划。'],
  ['代表：OpenRUA', 'ROS 2 原生接口', '通过原生机器人栈读状态、写程序；工具、权限和本体适配不可省略。'],
  ['代表：ORA', '结构化工具', '用类型化感知与运动请求维持模型闭环，便于验证、记录与比较。'],
  ['代表：PEAR、Neso', '直接末端目标', '模型以反馈选下一动作目标；可后训练，但伺服与约束仍在下层。'],
  ['可组合路线', 'VLA／技能混合', '智能体组织任务，较快的学习策略执行；需明确定义回传的失败信号。'],
];
const statusNames = {open:'可确认公开在招', unlisted:'原链接不再公开', unknown:'无法确认在招', pool:'人才库／常设征集'};

function el(tag, text, className) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (className) item.className = className;
  return item;
}
function anchor(text, href) {
  const item = el('a', text);
  if (href && (href.startsWith('https://') || href.startsWith('../'))) item.href = href;
  return item;
}
function docUrl(path) { return (location.protocol === 'file:' ? '../' : DOC_ROOT) + path; }
function chip(text, warn = false) { return el('span', text, warn ? 'chip warn' : 'chip'); }
function opt(value, label) { const o = el('option', label); o.value = value; return o; }
function detail(label, content) {
  const item = el('details');
  item.append(el('summary', label), el('p', content));
  return item;
}
function links(...items) { const wrap = el('div', null, 'record-links'); wrap.append(...items); return wrap; }
function contains(value, fields) {
  return value.trim().toLowerCase().split(/\s+/u).every(term => fields.some(field => String(field ?? '').toLowerCase().includes(term)));
}
function watch(type, ids, fn) { for (const id of ids) byId(id).addEventListener(type, fn); }

for (const link of document.querySelectorAll('[data-doc]')) link.href = docUrl(link.dataset.doc);
const buttons = stageData.map(([name], index) => {
  const button = el('button', null, 'node');
  button.type = 'button';
  button.setAttribute('aria-controls', 'stage-detail');
  button.append(el('span', String(index + 1).padStart(2, '0')), document.createTextNode(name));
  button.addEventListener('click', () => showStage(index));
  return button;
});
function showStage(index) {
  buttons.forEach((button, number) => button.setAttribute('aria-pressed', String(number === index)));
  const [name, title, description] = stageData[index];
  byId('stage-detail').replaceChildren(el('p', `阶段 ${index + 1} / ${name}`, 'eyebrow'), el('h3', title), el('p', description));
}
byId('nodes').append(...buttons);
showStage(0);
for (const [label, title, text] of routes) {
  const route = el('article');
  route.append(chip(label), el('h4', title), el('p', text));
  byId('routes').append(route);
}

const data = globalThis.RUA_DATA;
if (!data || !Array.isArray(data.research) || !Array.isArray(data.snapshots)) {
  byId('data-error').hidden = false;
} else {
  const snapshots = [...data.snapshots].sort((a, b) => b.doc.localeCompare(a.doc));
  byId('research-count').textContent = data.research.length;
  byId('snapshot-count').textContent = snapshots.length;

  function renderResearch() {
    const kind = byId('research-kind').value;
    const query = byId('research-query').value;
    const direction = byId('research-order').value === 'old' ? 1 : -1;
    const selected = data.research.filter(r => (kind === 'all' || kind === r.kind) && contains(query, [r.title, r.date, r.meta, r.description, r.note]))
      .sort((a, b) => direction * a.date.localeCompare(b.date));
    byId('research-result').textContent = `${selected.length} / ${data.research.length} 条研究记录`;
    byId('research-list').replaceChildren(...(selected.length ? selected.map(r => {
      const item = el('li');
      const time = el('time', r.date); time.dateTime = r.date; time.title = r.stamp;
      const copy = el('div', null, 'record');
      copy.append(chip(r.kind === 'foundation' ? '前置／相邻' : 'RUA／项目'), ' ', chip(`${r.confidence} 级证据`, r.confidence === 'C'),
        el('h3', r.title), el('p', r.meta, 'byline'), el('p', r.description), detail('证据限制', r.note),
        links(anchor('原始来源 ↗', r.source), anchor('研究笔记 ↗', docUrl(r.doc))));
      item.append(time, copy);
      return item;
    }) : [el('li', '没有匹配的研究记录。', 'empty')]));
  }

  function currentSnapshot() { return snapshots[Number(byId('snapshot').value)]; }
  function setSnapshot() {
    const snapshot = currentSnapshot();
    const companies = [...new Set((snapshot?.jobs ?? []).map(job => job.company))].sort();
    byId('company').replaceChildren(opt('all', '全部公司'), ...companies.map(company => opt(company, company)));
    if (snapshot) byId('snapshot-link').href = docUrl(snapshot.doc);
    else byId('snapshot-link').removeAttribute('href');
    renderJobs();
  }
  function renderJobs() {
    const snapshot = currentSnapshot();
    const status = byId('job-status').value;
    const company = byId('company').value;
    const query = byId('job-query').value;
    const allJobs = snapshot?.jobs ?? [];
    const jobs = allJobs.filter(job => (status === 'all' || job.status === status) && (company === 'all' || job.company === company) &&
      contains(query, [job.title, job.company, job.id, job.category, job.summary, job.requirements, job.location]));
    byId('jobs-result').textContent = `${jobs.length} / ${allJobs.length} 条核验记录 · ${snapshot?.date ?? '无快照'}`;
    byId('job-list').replaceChildren(...(jobs.length ? jobs.map(job => {
      const item = el('li', null, 'record');
      const heading = el('h3');
      heading.append(anchor(job.title, job.source));
      item.append(chip(statusNames[job.status], job.status !== 'open'), ' ', chip(`${job.confidence} 级状态证据`, job.confidence === 'C'), heading,
        el('p', `${job.company} · ${job.location} · 发布人员：${job.publisher}`, 'byline'), el('p', `发布日期：${job.posted}`, 'byline'),
        el('code', job.id, 'id'), el('p', job.category, 'byline'), el('p', job.summary),
        detail('要求与优先项', job.requirements), detail('状态依据与限制', job.stateNote));
      return item;
    }) : [el('li', allJobs.length ? '没有匹配的岗位记录。' : '尚无岗位快照。', 'empty')]));
  }

  byId('snapshot').replaceChildren(...snapshots.map((snapshot, index) => opt(String(index), snapshot.label)));
  watch('input', ['research-query'], renderResearch);
  watch('change', ['research-kind', 'research-order'], renderResearch);
  watch('input', ['job-query'], renderJobs);
  watch('change', ['company', 'job-status'], renderJobs);
  watch('change', ['snapshot'], setSnapshot);
  renderResearch();
  setSnapshot();
}
