/* Fitness Tracker — minimalist red/yellow/green day log.
   All data lives in localStorage under KEY. No backend. */

(() => {
'use strict';

const KEY   = 'fitness-tracker.v1';
const CLS   = { red:'r', yellow:'y', green:'g' };
const ORDER = ['green','yellow','red'];
const LABEL = { red:'Red', yellow:'Yellow', green:'Green' };
const MSG = {
  green: [
    "Way to go, my friend. Home food and a workout \u2014 that is a complete day.\u00a0\ud83d\udcaa",
    "Both boxes ticked. Days like this are what the whole thing is built on.\u00a0\u2705",
    "Strong day, my friend. Your future self just said thank you.\u00a0\ud83d\ude4f",
    "You cooked and you trained. That is showing up for yourself.\u00a0\ud83d\udd25",
    "Green again. You are not lucky, my friend, you are consistent.\u00a0\ud83c\udf31",
    "Full marks today. Rest well, you have earned every bit of it.\u00a0\u2b50",
    "Quietly, days like this are how everything changes.\u00a0\ud83c\udf04",
    "Proud of you, my friend. Same again tomorrow?\u00a0\ud83c\udf89"
  ],
  yellow: [
    "Ate well at home, my friend. That is a solid foundation.\u00a0\ud83c\udf72",
    "No workout today, and that is alright \u2014 you still fed yourself right.\u00a0\ud83d\udc4d",
    "Half the battle won. Tomorrow the shoes go on.\u00a0\ud83d\udc5f",
    "Home food is a real win, my friend. Do not sell it short.\u00a0\ud83c\udfe0",
    "A steady day. Not every day has to be a big one.\u00a0\ud83d\ude0c",
    "You stayed in control of your plate, and that counts for a lot.\u00a0\ud83e\udd57",
    "Good, honest day. Rest up and go again tomorrow.\u00a0\ud83c\udf19",
    "Yellow still moves you forward, my friend. Forward is forward.\u00a0\ud83d\udeb6"
  ],
  red: [
    "Do not worry, my friend. You work hard \u2014 you were allowed to enjoy today.\u00a0\ud83e\udd17",
    "One meal out undoes nothing. You are still very much on track.\u00a0\ud83e\udded",
    "It happened, and it is fine. Tomorrow\u2019s plate is a fresh one.\u00a0\ud83c\udf05",
    "Be kind to yourself, my friend. Progress was never a straight line.\u00a0\ud83d\udc9b",
    "You logged it honestly, and that is the hard part. Onwards.\u00a0\ud83d\udc4a",
    "Food is joy too, my friend. Tomorrow we get back to it.\u00a0\ud83c\udf55",
    "No guilt here. One day does not define the month.\u00a0\ud83e\udef6",
    "You deserved a good day. Rest, reset, and go again.\u00a0\ud83d\udd04"
  ]
};

const DOW   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MON   = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MON_S = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ───────── data ───────── */

let days = {};   // { 'YYYY-MM-DD': 'red' | 'yellow' | 'green' }

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const src = parsed && parsed.days ? parsed.days : parsed;
    const out = {};
    for (const k in src) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && CLS[src[k]]) out[k] = src[k];
    }
    return out;
  } catch (e) {
    console.warn('load failed', e);
    return {};
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, days }));
  } catch (e) {
    toast('Could not save — storage unavailable');
  }
}

/* ───────── dates ───────── */

const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => keyOf(new Date());
const shiftKey = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };

/* ───────── state ───────── */

let view     = 'today';
let calYear  = new Date().getFullYear();
let calMonth = new Date().getMonth();
let heatYear = new Date().getFullYear();
let sheetKey = null;
let editing  = false;   // Today is in pick mode even though a rating exists
let pending  = null;    // the unsaved selection

/* ───────── rendering ───────── */

/* Stable per day, so the message never reshuffles on re-render, and the
   step of 7 over 8 entries means two days running never share one. */
function pickMsg(k, r) {
  const list = MSG[r];
  const n = Math.floor(parseKey(k).getTime() / 86400000);
  return list[(((n * 7) % list.length) + list.length) % list.length];
}

function renderToday() {
  const k = todayKey(), d = new Date();
  $('#todayDow').textContent  = d.toLocaleDateString(undefined, { weekday: 'long' });
  $('#todayDate').textContent = `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;

  const saved = days[k];
  const showSaved = Boolean(saved) && !editing;

  $('#pickState').classList.toggle('hidden', showSaved);
  $('#savedState').classList.toggle('hidden', !showSaved);

  if (showSaved) {
    $('#savedCard').className = 'saved-card c-' + saved;
    $('#savedTitle').textContent = `Today was ${LABEL[saved]}`;
    $('#savedMsg').textContent = pickMsg(k, saved);
  } else {
    $('#todayPrompt').textContent = saved ? 'Change how today went' : 'How was today?';
    $$('#todayChoices .choice').forEach(b => b.classList.toggle('is-on', b.dataset.rating === pending));

    const btn = $('#btnSave');
    const clearing = !pending && Boolean(saved);
    btn.disabled = !pending && !clearing;
    btn.classList.toggle('clear', clearing);
    btn.textContent = clearing ? 'Remove today\u2019s rating' : 'Save';
    btn.style.setProperty('--sel', pending ? `var(--${pending})` : '');
  }

  const wrap = $('#miniWeek');
  wrap.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const dk = shiftKey(k, -i);
    const el = document.createElement('div');
    el.className = 'mw' + (i === 0 ? ' is-today' : '');
    el.innerHTML =
      `<span class="mw-dot ${CLS[days[dk]] || ''}"></span>` +
      `<span class="mw-lab">${DOW[parseKey(dk).getDay()][0]}</span>`;
    wrap.appendChild(el);
  }
}

function renderCalendar() {
  $('#monthLabel').textContent = `${MON[calMonth]} ${calYear}`;

  const dowRow = $('#dowRow');
  if (!dowRow.childElementCount) dowRow.innerHTML = DOW.map(d => `<span>${d[0]}</span>`).join('');

  const first  = new Date(calYear, calMonth, 1).getDay();
  const total  = new Date(calYear, calMonth + 1, 0).getDate();
  const tk     = todayKey();
  const grid   = $('#calGrid');
  const counts = { red: 0, yellow: 0, green: 0 };
  let html = '';

  for (let i = 0; i < first; i++) html += '<div class="cell blank"></div>';
  for (let n = 1; n <= total; n++) {
    const k = `${calYear}-${pad(calMonth + 1)}-${pad(n)}`;
    const r = days[k];
    if (r) counts[r]++;
    const cls = [
      'cell',
      CLS[r] || '',
      k === tk ? 'is-today' : '',
      k > tk ? 'future' : ''
    ].filter(Boolean).join(' ');
    html += `<button class="${cls}" data-key="${k}">${n}</button>`;
  }
  grid.innerHTML = html;

  $('#monthSummary').innerHTML = ORDER.map(r =>
    `<div class="ms ${CLS[r]}"><p class="ms-num">${counts[r]}</p><p class="ms-lab">${LABEL[r]}</p></div>`
  ).join('');
}

function streak(test) {
  let k = todayKey();
  if (!days[k]) k = shiftKey(k, -1);   // today not logged yet — don't break the run
  let n = 0;
  while (days[k] && test(days[k])) { n++; k = shiftKey(k, -1); }
  return n;
}

function bestGreenRun() {
  const ks = Object.keys(days).filter(k => days[k] === 'green').sort();
  let best = 0, run = 0, prev = null;
  for (const k of ks) {
    run = (prev && shiftKey(prev, 1) === k) ? run + 1 : 1;
    if (run > best) best = run;
    prev = k;
  }
  return best;
}

function renderStats() {
  const all = Object.values(days);
  const counts = { red: 0, yellow: 0, green: 0 };
  all.forEach(r => counts[r]++);
  const total = all.length || 1;

  $('#statGreenStreak').textContent = streak(r => r === 'green');
  $('#statCleanStreak').textContent = streak(r => r !== 'red');
  $('#statBestGreen').textContent   = bestGreenRun();
  $('#statLogged').textContent      = all.length;

  $('#allTimeBar').innerHTML = ORDER
    .filter(r => counts[r])
    .map(r => `<i class="${CLS[r]}" style="width:${(counts[r] / total) * 100}%"></i>`)
    .join('');

  $('#allTimeLegend').innerHTML = ORDER.map(r =>
    `<span class="lg"><i class="s-${r}"></i>${LABEL[r]} <b>${counts[r]}</b>` +
    `<span>(${all.length ? Math.round((counts[r] / total) * 100) : 0}%)</span></span>`
  ).join('');

  renderHeat();
}

function renderHeat() {
  $('#heatYearLabel').textContent = heatYear;
  const tk = todayKey();
  let html = '';

  for (let m = 0; m < 12; m++) {
    const len = new Date(heatYear, m + 1, 0).getDate();
    let cells = '';
    for (let d = 1; d <= 31; d++) {
      if (d > len) { cells += '<span class="hc void"></span>'; continue; }
      const k = `${heatYear}-${pad(m + 1)}-${pad(d)}`;
      const cls = ['hc', CLS[days[k]] || '', k === tk ? 'is-today' : ''].filter(Boolean).join(' ');
      cells += `<span class="${cls}" title="${k}${days[k] ? ' · ' + LABEL[days[k]] : ''}"></span>`;
    }
    html += `<div class="heat-row"><b>${MON_S[m]}</b>${cells}</div>`;
  }
  $('#heat').innerHTML = html;
}

function renderAll() {
  renderToday();
  renderCalendar();
  renderStats();
}

/* ───────── navigation ───────── */

function setView(v) {
  view = v;
  $$('.view').forEach(s => s.classList.toggle('is-active', s.id === 'view-' + v));
  $$('.tab').forEach(t => t.classList.toggle('is-active', t.dataset.view === v));
  $('#topTitle').textContent = v === 'today' ? 'Today' : v === 'calendar' ? 'Calendar' : 'Stats';
  window.scrollTo(0, 0);
  if (v === 'today') renderToday();
  if (v === 'calendar') renderCalendar();
  if (v === 'stats') renderStats();
}

/* ───────── sheets ───────── */

function openSheet(id) {
  $('#scrim').hidden = false;
  $(id).hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeSheets() {
  $('#scrim').hidden = true;
  $('#daySheet').hidden = true;
  $('#settingsSheet').hidden = true;
  sheetKey = null;
  document.body.style.overflow = '';
}

function openDay(k) {
  sheetKey = k;
  const d = parseKey(k);
  const isToday = k === todayKey();
  $('#sheetTitle').textContent = isToday
    ? 'Today'
    : d.toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
  $$('#sheetChoices .choice').forEach(b => b.classList.toggle('is-on', b.dataset.rating === days[k]));
  $('#sheetClear').classList.toggle('hidden', !days[k]);
  openSheet('#daySheet');
}

/* ───────── mutations ───────── */

function setRating(k, r) {
  if (r) days[k] = r; else delete days[k];
  save();
  renderAll();
  if (navigator.vibrate) navigator.vibrate(8);
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ───────── backup ───────── */

async function exportData() {
  const payload = JSON.stringify({ v: 1, exported: new Date().toISOString(), days }, null, 2);
  const name = `fitness-tracker-${todayKey()}.json`;
  const file = new File([payload], name, { type: 'application/json' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Backup saved');
}

function importData(file) {
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const parsed = JSON.parse(fr.result);
      const src = parsed && parsed.days ? parsed.days : parsed;
      let n = 0;
      for (const k in src) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && CLS[src[k]]) { days[k] = src[k]; n++; }
      }
      if (!n) { toast('No days found in that file'); return; }
      save(); renderAll(); closeSheets();
      toast(`Imported ${n} day${n === 1 ? '' : 's'}`);
    } catch (e) {
      toast("That file isn't a valid backup");
    }
  };
  fr.onerror = () => toast('Could not read that file');
  fr.readAsText(file);
}

/* ───────── layout diagnostics ───────── */

function renderDiag() {
  const cs = getComputedStyle($('#safeProbe'));
  const vv = window.visualViewport;
  const mode = window.matchMedia('(display-mode: standalone)').matches ? 'standalone'
             : navigator.standalone ? 'standalone (legacy)' : 'browser';
  const bar = $('.tabbar').getBoundingClientRect();
  $('#diag').textContent = [
    `mode     ${mode}`,
    `safe-top ${cs.paddingTop}`,
    `safe-bot ${cs.paddingBottom}`,
    `window   ${innerWidth} x ${innerHeight}`,
    `screen   ${screen.width} x ${screen.height}  dpr ${devicePixelRatio}`,
    `visual   ${vv ? Math.round(vv.width) + ' x ' + Math.round(vv.height) : 'n/a'}`,
    `bar      top ${Math.round(bar.top)}  h ${Math.round(bar.height)}`,
    `bar-gap  ${Math.round(innerHeight - bar.bottom)}px below bar`
  ].join('\n');
}

/* ───────── wiring ───────── */

function bind() {
  $('#tabbar').addEventListener('click', e => {
    const t = e.target.closest('.tab');
    if (t) setView(t.dataset.view);
  });

  $('#todayChoices').addEventListener('click', e => {
    const b = e.target.closest('.choice');
    if (!b) return;
    pending = pending === b.dataset.rating ? null : b.dataset.rating;   // tap again to deselect
    if (navigator.vibrate) navigator.vibrate(6);
    renderToday();
  });

  $('#btnSave').addEventListener('click', () => {
    const k = todayKey();
    if (!pending && !days[k]) return;
    const next = pending;
    editing = false;
    pending = null;
    setRating(k, next);
  });

  $('#btnChange').addEventListener('click', () => {
    editing = true;
    pending = days[todayKey()] || null;
    renderToday();
  });

  $('#prevMonth').addEventListener('click', () => { if (--calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
  $('#nextMonth').addEventListener('click', () => { if (++calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });
  $('#monthLabel').addEventListener('click', () => {
    const n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); renderCalendar();
  });

  $('#calGrid').addEventListener('click', e => {
    const c = e.target.closest('.cell');
    if (c && c.dataset.key) openDay(c.dataset.key);
  });

  $('#sheetChoices').addEventListener('click', e => {
    const b = e.target.closest('.choice');
    if (!b || !sheetKey) return;
    setRating(sheetKey, days[sheetKey] === b.dataset.rating ? null : b.dataset.rating);
    closeSheets();
  });
  $('#sheetClear').addEventListener('click', () => { if (sheetKey) setRating(sheetKey, null); closeSheets(); });

  $('#prevYear').addEventListener('click', () => { heatYear--; renderHeat(); });
  $('#nextYear').addEventListener('click', () => { heatYear++; renderHeat(); });

  $('#btnSettings').addEventListener('click', () => {
    renderDiag();
    const n = Object.keys(days).length;
    $('#setFoot').textContent =
      `${n} day${n === 1 ? '' : 's'} stored on this device.\nData never leaves your phone — export a backup now and then.`;
    openSheet('#settingsSheet');
  });
  $('#btnExport').addEventListener('click', exportData);
  $('#btnImport').addEventListener('click', () => $('#fileInput').click());
  $('#fileInput').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (f) importData(f);
    e.target.value = '';
  });
  $('#btnReset').addEventListener('click', () => {
    if (!confirm('Erase every rating on this device? This cannot be undone.')) return;
    days = {}; save(); renderAll(); closeSheets(); toast('All data erased');
  });

  $('#scrim').addEventListener('click', closeSheets);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });

  // swipe between months
  let sx = 0, sy = 0;
  const grid = $('#view-calendar');
  grid.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  grid.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0) { if (++calMonth > 11) { calMonth = 0; calYear++; } }
      else        { if (--calMonth < 0)  { calMonth = 11; calYear--; } }
      renderCalendar();
    }
  }, { passive: true });

  // re-check the date when the app comes back to the foreground
  let lastDay = todayKey();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (todayKey() !== lastDay) {
      lastDay = todayKey();
      const n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); heatYear = n.getFullYear();
      editing = false; pending = null;
    }
    days = load();
    renderAll();
  });
}

/* ───────── boot ───────── */

days = load();
bind();
setView('today');
renderAll();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

})();
