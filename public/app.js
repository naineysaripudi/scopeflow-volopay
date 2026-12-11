let briefs = [];
let current = null;

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  if (!response.ok) throw new Error(await response.text());
  return response.status === 204 ? null : response.json();
}

function toast(message) {
  const element = document.getElementById('toast');
  element.textContent = message;
  element.classList.add('show');
  setTimeout(() => element.classList.remove('show'), 2200);
}

function renderList() {
  const list = document.getElementById('briefList');
  list.innerHTML = '';
  briefs.forEach(brief => {
    const button = document.createElement('button');
    button.className = `brief-item${current && current.id === brief.id ? ' active' : ''}`;
    button.innerHTML = `<strong>${escapeHtml(brief.title)}</strong><small>${escapeHtml(brief.client || 'No client')} · ${escapeHtml(brief.status)}</small>`;
    button.onclick = () => openBrief(brief.id);
    list.appendChild(button);
  });
}

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value ?? '';
  return element.innerHTML;
}

function renderListValues(containerId, values) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  (values || []).forEach(value => addListRow(containerId, value));
  if (!values || values.length === 0) addListRow(containerId, '');
}

function addListRow(containerId, value = '') {
  const row = document.createElement('div');
  row.className = 'list-row';
  row.innerHTML = `<input value="${escapeHtml(value)}" placeholder="${containerId === 'objectives' ? 'What will this achieve?' : 'What will you deliver?'}"><button class="remove-row" title="Remove">×</button>`;
  row.querySelector('.remove-row').onclick = () => row.remove();
  document.getElementById(containerId).appendChild(row);
}

function openBrief(id) {
  const brief = briefs.find(item => item.id === id);
  if (!brief) return;
  current = brief;
  history.replaceState(null, '', `/brief/${id}`);
  document.getElementById('title').value = brief.title || '';
  document.getElementById('client').value = brief.client || '';
  document.getElementById('summary').value = brief.summary || '';
  document.getElementById('timeline').value = brief.timeline || '';
  document.getElementById('budget').value = brief.budget || '';
  document.getElementById('constraints').value = brief.constraints || '';
  document.getElementById('status').value = brief.status || 'Draft';
  document.getElementById('breadcrumbClient').textContent = brief.client || 'Projects';
  document.getElementById('breadcrumbTitle').textContent = brief.title || 'Brief';
  document.getElementById('updatedAt').textContent = `Updated ${new Date(brief.updatedAt).toLocaleDateString()}`;
  renderListValues('objectives', brief.objectives);
  renderListValues('deliverables', brief.deliverables);
  renderList();
}

function collectBrief() {
  const values = id => [...document.querySelectorAll(`#${id} input`)].map(input => input.value.trim()).filter(Boolean);
  return {
    title: document.getElementById('title').value.trim(),
    client: document.getElementById('client').value.trim(),
    summary: document.getElementById('summary').value.trim(),
    objectives: values('objectives'),
    deliverables: values('deliverables'),
    timeline: document.getElementById('timeline').value.trim(),
    budget: document.getElementById('budget').value.trim(),
    constraints: document.getElementById('constraints').value.trim(),
    status: document.getElementById('status').value
  };
}

async function saveBrief() {
  if (!current) return;
  const data = collectBrief();
  const saved = await api(`/api/briefs/${current.id}`, { method: 'PUT', body: JSON.stringify(data) });
  current = saved;
  const index = briefs.findIndex(item => item.id === saved.id);
  briefs[index] = saved;
  openBrief(saved.id);
  toast('Changes saved');
}

async function createBrief() {
  const brief = await api('/api/briefs', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Untitled project',
      client: '',
      summary: '',
      objectives: [],
      deliverables: [],
      timeline: '',
      budget: '',
      constraints: '',
      status: 'Draft'
    })
  });
  briefs.unshift(brief);
  openBrief(brief.id);
  document.getElementById('title').focus();
  toast('New brief created');
}

document.getElementById('newBrief').onclick = createBrief;
document.getElementById('saveButton').onclick = saveBrief;
document.getElementById('printButton').onclick = () => window.print();
document.getElementById('shareButton').onclick = async () => {
  if (!current) return;
  const url = `${location.origin}/share/${current.id}`;
  await navigator.clipboard.writeText(url);
  toast('Share link copied');
};
document.querySelectorAll('.add-row').forEach(button => {
  button.onclick = () => addListRow(button.dataset.list);
});
document.getElementById('title').addEventListener('input', event => {
  document.getElementById('breadcrumbTitle').textContent = event.target.value || 'Brief';
});

async function init() {
  briefs = await api('/api/briefs');
  const match = location.pathname.match(/^\/(?:brief|share)\/([^/]+)$/);
  if (match && briefs.some(item => item.id === match[1])) {
    openBrief(match[1]);
  } else if (briefs[0]) {
    openBrief(briefs[0].id);
  }
}

init().catch(error => toast(error.message));
