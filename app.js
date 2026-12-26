'use strict';
/* 開 App — personal shortcut launcher. Data lives only on this device. */
const BUILD = 'v3';
const PREFS_KEY = 'launcher.prefs.v1';
const LS_KEY = 'launcher.shortcuts.v1';
const SEED = [
  { id: 'seed-buseta', name: '出行通HK', url: 'https://bmokpy.github.io/bus-eta/', note: '巴士到站 · 路線規劃', pinned: true },
  { id: 'seed-todo', name: '待辦', url: 'https://bmokhermes.github.io/exp-todo-list/', note: '個人待辦清單', pinned: true }
];

const $ = (s) => document.querySelector(s);
const els = {};
let items = [];
let editing = false;
let editingId = null;
let armedTimer = null;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function uid() { return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } }
function normalizeUrl(raw) {
  let v = String(raw || '').trim();
  if (!v) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
  try {
    const u = new URL(v);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.href;
  } catch { return null; }
}
function hueFor(url) {
  const h = hostOf(url);
  let n = 0;
  for (const c of h) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return 'hue' + (n % 6);
}
function monogram(name) {
  const n = String(name || '').trim();
  if (!n) return '?';
  if (/[\u3040-\u30ff\u4e00-\u9fff\u3400-\u4dbf]/.test(n)) return [...n].slice(0, 2).join('');
  const words = n.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return n.slice(0, 2).toUpperCase();
}

function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw === null) {           // first open only; an emptied list must stay empty
      items = SEED.map((x) => ({ ...x }));
      save(false);
      return;
    }
    const parsed = JSON.parse(raw);
    items = Array.isArray(parsed) ? parsed.filter(validItem) : [];
  } catch { items = []; }
}
function validItem(x) {
  return x && typeof x === 'object' && typeof x.name === 'string' && typeof x.url === 'string' && !!normalizeUrl(x.url);
}
function save(announce = true) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(items)); }
  catch (e) { if (announce) toast('儲存失敗：裝置空間不足或拒絕寫入'); }
}

function visibleItems() {
  const q = els.q.value.trim().toLowerCase();
  if (!q) return items;
  return items.filter((it) =>
    it.name.toLowerCase().includes(q) ||
    String(it.note || '').toLowerCase().includes(q) ||
    hostOf(it.url).toLowerCase().includes(q));
}

const EXT_ICON = '<svg class="exticon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
const PIN_ICON = '<svg class="pinmark" viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2.5 14.6 8l6 0.8-4.4 4.1 1.1 5.9L12 16l-5.3 2.8 1.1-5.9L3.4 8.8l6-0.8Z"/></svg>';

function rowHTML(it) {
  const tile = `<span class="tile ${hueFor(it.url)}" aria-hidden="true">${esc(monogram(it.name))}</span>`;
  const body = `<span class="rowbody"><span class="rowname" title="${esc(it.name)}">${esc(it.name)}</span>${it.note ? `<span class="rowsub" title="${esc(it.note)}">${esc(it.note)}</span>` : ''}</span>`;
  if (editing) {
    return `<div class="row" data-id="${esc(it.id)}">${tile}${body}<span class="rowedit">
      <button type="button" class="btn ghost" data-act="pin">${it.pinned ? '取消釘選' : '釘選'}</button>
      <button type="button" class="btn ghost" data-act="edit">修改</button>
      <button type="button" class="btn ghost" data-act="del">刪除</button>
    </span></div>`;
  }
  return `<a class="row" href="${esc(it.url)}" data-id="${esc(it.id)}" rel="noopener">${tile}${body}
    <span class="rowmeta">${it.pinned ? PIN_ICON : ''}<span class="host mono">${esc(hostOf(it.url))}</span>${EXT_ICON}</span></a>`;
}

function render() {
  const vis = visibleItems();
  const pinned = vis.filter((x) => x.pinned);
  const other = vis.filter((x) => !x.pinned);
  els.listPinned.innerHTML = pinned.map(rowHTML).join('');
  els.listOther.innerHTML = other.map(rowHTML).join('');
  els.secPinned.hidden = pinned.length === 0;
  els.secOther.hidden = other.length === 0;
  const searching = els.q.value.trim() !== '';
  els.empty.hidden = vis.length !== 0;
  if (vis.length === 0) {
    els.emptyTitle.textContent = searching ? '搵唔到符合嘅捷徑' : '未有捷徑';
    els.emptyNote.textContent = searching ? '試下改短個搜尋字，或者撳「新增捷徑」加返。' : '撳「新增捷徑」，貼上 app 或網站網址。';
    els.emptyAdd.hidden = false;
  }
  els.count.textContent = searching ? `顯示 ${vis.length} / ${items.length}` : `共 ${items.length} 個`;
}

let toastTimer = null;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2600);
}

function openEditor(it) {
  editingId = it ? it.id : null;
  els.editorTitle.textContent = it ? '修改捷徑' : '新增捷徑';
  els.fName.value = it ? it.name : '';
  els.fUrl.value = it ? it.url : '';
  els.fNote.value = it ? (it.note || '') : '';
  els.fPinned.checked = it ? !!it.pinned : false;
  els.formError.hidden = true;
  els.formError.textContent = '';
  if (typeof els.editor.showModal === 'function') els.editor.showModal();
  else els.editor.setAttribute('open', '');
  els.fName.focus();
}
function closeEditor() {
  if (typeof els.editor.close === 'function') els.editor.close();
  else els.editor.removeAttribute('open');
}

function formError(msg) {
  els.formError.textContent = msg;
  els.formError.hidden = false;
}

function onSubmit(e) {
  e.preventDefault();
  if (e.isComposing) return;
  const name = els.fName.value.trim();
  const url = normalizeUrl(els.fUrl.value);
  if (!name) return formError('請填名稱。');
  if (!url) return formError('網址格式唔啱。可以填 bmokpy.github.io/bus-eta，唔使加 https://。');
  const note = els.fNote.value.trim();
  const pinned = els.fPinned.checked;
  if (editingId) {
    const it = items.find((x) => x.id === editingId);
    if (it) Object.assign(it, { name, url, note, pinned });
    toast('已更新捷徑');
  } else {
    items.push({ id: uid(), name, url, note, pinned });
    toast('已新增捷徑');
  }
  save();
  closeEditor();
  render();
}

function disarm(btn) {
  if (!btn) return;
  btn.classList.remove('danger-arm');
  btn.textContent = btn.dataset.label || '刪除';
  delete btn.dataset.label;
}
function onListClick(e) {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const row = btn.closest('.row');
  const it = items.find((x) => x.id === row.dataset.id);
  if (!it) return;
  const act = btn.dataset.act;
  if (act === 'pin') {
    it.pinned = !it.pinned;
    save(); render();
    toast(it.pinned ? '已釘選到「常用」' : '已取消釘選');
  } else if (act === 'edit') {
    openEditor(it);
  } else if (act === 'del') {
    if (!btn.dataset.label) {           // two-tap confirm, no native confirm()
      btn.dataset.label = btn.textContent;
      btn.textContent = '再撳確認刪除';
      btn.classList.add('danger-arm');
      clearTimeout(armedTimer);
      armedTimer = setTimeout(() => disarm(btn), 3000);
      toast('再撳一次先真刪');
    } else {
      clearTimeout(armedTimer);
      items = items.filter((x) => x.id !== it.id);
      save(); render();
      toast('已刪除捷徑');
    }
  }
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'launcher-shortcuts.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`已匯出 ${items.length} 個捷徑`);
}

async function importJSON(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.items;
    if (!Array.isArray(list)) throw new Error('bad shape');
    const known = new Set(items.map((x) => normalizeUrl(x.url)));
    let added = 0;
    for (const raw of list) {
      if (!validItem(raw)) continue;
      const url = normalizeUrl(raw.url);
      if (known.has(url)) continue;
      items.push({ id: uid(), name: String(raw.name).trim(), url, note: String(raw.note || '').trim(), pinned: !!raw.pinned });
      known.add(url);
      added++;
    }
    save(); render();
    toast(`匯入 ${added} 個新捷徑（重複網址跳過）`);
  } catch { toast('匯入失敗：檔案格式唔啱'); }
}

function initLayout() {
  let layout = 'tiles';
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    if (['tiles', 'rows', 'grid'].includes(p.layout)) layout = p.layout;
  } catch { /* default tiles */ }
  const apply = (v) => {
    document.body.dataset.layout = v;
    document.querySelectorAll('#layoutSeg [data-layout]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.layout === v)));
  };
  apply(layout);
  document.querySelectorAll('#layoutSeg [data-layout]').forEach((b) =>
    b.addEventListener('click', () => {
      apply(b.dataset.layout);
      try { localStorage.setItem(PREFS_KEY, JSON.stringify({ layout: b.dataset.layout })); } catch { /* private mode */ }
    }));
}
function initClock() {
  if (!els.clock) return;
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const tick = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    els.clock.textContent = `${d.getMonth() + 1}月${d.getDate()}日 (${WD[d.getDay()]}) ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  tick();
  setInterval(tick, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}
function initKeys() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.isComposing || e.keyCode === 229) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    e.preventDefault();
    els.q.focus();
    els.q.select();
  });
}
function boot() {
  ['q', 'count', 'listPinned', 'listOther', 'secPinned', 'secOther', 'empty', 'emptyTitle', 'emptyNote', 'emptyAdd',
   'editToggle', 'addBtn', 'editor', 'editorForm', 'editorTitle', 'fName', 'fUrl', 'fNote', 'fPinned',
   'formError', 'cancelBtn', 'exportBtn', 'importFile', 'toast', 'ver', 'clock'].forEach((id) => { els[id] = document.getElementById(id); });
  els.ver.textContent = BUILD;
  document.querySelector('meta[name="app-build"]').setAttribute('content', BUILD);

  load();
  render();
  initLayout();
  initClock();
  initKeys();

  els.q.addEventListener('input', render);
  els.q.addEventListener('keydown', (e) => {           // IME guard: Enter during composition must not act
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') e.preventDefault();
  });
  els.editToggle.addEventListener('click', () => {
    editing = !editing;
    els.editToggle.setAttribute('aria-pressed', String(editing));
    els.editToggle.textContent = editing ? '完成' : '編輯';
    render();
  });
  els.addBtn.addEventListener('click', () => openEditor(null));
  els.emptyAdd.addEventListener('click', () => openEditor(null));
  els.cancelBtn.addEventListener('click', closeEditor);
  els.editorForm.addEventListener('submit', onSubmit);
  document.getElementById('main').addEventListener('click', onListClick);
  els.exportBtn.addEventListener('click', exportJSON);
  els.importFile.addEventListener('change', () => { importJSON(els.importFile.files[0]); els.importFile.value = ''; });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((r) => r.update().catch(() => {}))
      .catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', boot);
