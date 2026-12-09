/* דף הניהול: קריאה וכתיבה של data/songs.json דרך GitHub API */
const $ = id => document.getElementById(id);
const PATH = 'data/songs.json';
let cfg = null, songs = [], editingId = null, beforeConvert = null, dirty = false;
let opts = { tones: [], overrides: {}, simple: {}, tracks: [], parts: [] }, signature = '';
let draftId = null, savedFiles = new Set();
const MAX_MB = 25, AUDIO_EXT = ['mp3', 'm4a', 'aac', 'ogg', 'opus', 'wav'], SCORE_EXT = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'svg'];
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const songId = () => editingId || draftId;
const ALL = Chords.order.filter(k => k);

const read = (s, k) => { try { return window[s].getItem(k); } catch { return null; } };
const write = (s, k, v) => { try { v === null ? window[s].removeItem(k) : window[s].setItem(k, v); } catch {} };

function status(msg, bad) {
  $('status').textContent = msg;
  $('status').className = bad ? 'bad' : '';
}

async function api(url, options = {}) {
  const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${url}`, {
    ...options,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  }).catch(() => { throw new Error(I18n.t('החיבור ל-GitHub נכשל. בדקו את החיבור לאינטרנט, או נסו קובץ קטן יותר.')); });
  if (!r.ok) {
    const detail = (await r.clone().json().catch(() => ({}))).message;
    const hints = {
      401: I18n.t('ה-Token שגוי או שפג תוקפו.'),
      403: I18n.t('אין הרשאה. ודאו של-Token יש Contents: Read and write.'),
      404: I18n.t('לא נמצא. בדקו שם משתמש, מאגר, ענף והרשאות ה-Token.'),
      409: I18n.t('הקובץ השתנה בינתיים. נסו לשמור שוב.')
    };
    const base = hints[r.status] || I18n.t('שגיאת GitHub ({code})', { code: r.status });
    throw new Error(base + (hints[r.status] && detail ? ` [${r.status}: ${detail}]` : detail ? ': ' + detail : ''));
  }
  return r.json();
}

const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
function encode(text) {
  let bin = '';
  for (const byte of new TextEncoder().encode(text)) bin += String.fromCharCode(byte);
  return btoa(bin);
}

async function load() {
  const file = await api(`contents/${PATH}?ref=${encodeURIComponent(cfg.branch)}`);
  // קבצים מעל 1MB מגיעים בלי תוכן, ואז קוראים אותם כ-blob
  const content = file.content || (await api(`git/blobs/${file.sha}`)).content;
  return { sha: file.sha, list: JSON.parse(decode(content)) };
}

/* תמיד טוען את הגרסה העדכנית, מחיל את השינוי ושומר */
async function commit(change, message) {
  const { sha, list } = await load();
  const next = change(list);
  await api(`contents/${PATH}`, {
    method: 'PUT',
    body: JSON.stringify({ message, sha, branch: cfg.branch, content: encode(JSON.stringify(next, null, 2) + '\n') })
  });
  songs = next;
}

function fillPicker() {
  const first = new Option(I18n.t('— בחירת שיר לעריכה —'), '');
  const rest = [...songs].sort((a, b) => a.title.localeCompare(b.title, 'he'))
    .map(s => new Option(s.artist ? `${s.title} – ${s.artist}` : s.title, s.id));
  $('picker').replaceChildren(first, ...rest);
  $('picker').value = editingId || '';
}

const draft = () => ({
  body: $('body').value, lang: $('lang').value, key: $('key').value.trim(),
  accidental: $('accidental').value, overrides: opts.overrides, simple: opts.simple
});

function mapRows(target, chords, values, suggest) {
  target.replaceChildren(...chords.map(chord => {
    const row = document.createElement('label');
    const name = document.createElement('span');
    const input = document.createElement('input');
    row.dir = input.dir = 'ltr';
    name.textContent = `${chord} →`;
    input.value = values()[chord] || '';
    input.placeholder = suggest(chord);
    input.oninput = () => {
      const v = input.value.trim();
      if (v) values(true)[chord] = v; else delete values()[chord];
    };
    input.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    row.append(name, input);
    return row;
  }));
  if (!chords.length) target.textContent = I18n.t('עדיין אין אקורדים בשיר.');
}

function fillTones(song) {
  for (const [id, keys] of [['editTone', ALL], ['previewTone', Chords.order]]) {
    const old = $(id).value;
    $(id).replaceChildren(...keys.map(k => new Option(Chords.toneName(song, k), k)));
    $(id).value = keys.includes(Number(old)) && old !== '' ? old : (id === 'editTone' ? '1' : '0');
  }
  $('tones').replaceChildren(...ALL.map(k => {
    const label = document.createElement('label');
    label.className = 'check';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = opts.tones.includes(k);
    box.onchange = () => { opts.tones = box.checked ? [...opts.tones, k] : opts.tones.filter(t => t !== k); };
    const text = document.createElement('bdi');
    text.textContent = Chords.toneName(song, k);
    label.append(box, text);
    return label;
  }));
}

/* בונה מחדש את הטבלאות רק כשמשהו שמשפיע עליהן השתנה, כדי לא לאבד את הסמן */
function drawOptions() {
  const song = draft(), chords = Chords.list(song.body);
  const toneSig = JSON.stringify([song.key, song.accidental]);
  if ($('tones').dataset.sig !== toneSig) { fillTones(song); $('tones').dataset.sig = toneSig; }
  const k = Number($('editTone').value);
  const next = JSON.stringify([chords, toneSig, k]);
  if (next === signature) return;
  signature = next;
  mapRows($('manual'), chords, create => create ? (opts.overrides[k] ||= {}) : (opts.overrides[k] || {}),
    c => Chords.transpose(c, Chords.signed(k), song.accidental));
  mapRows($('simpleMap'), chords, () => opts.simple, c => Chords.simplify(c));
}

function preview() {
  $('body').dir = $('lang').value === 'en' ? 'ltr' : 'rtl';
  drawOptions();
  Chords.render($('preview'), draft(), Number($('previewTone').value), $('previewSimple').checked);
}

/* שומר רק הגדרות של אקורדים שעדיין קיימים בשיר */
function cleanOptions(body) {
  const chords = Chords.list(body);
  const keep = map => Object.fromEntries(Object.entries(map || {}).filter(([c]) => chords.includes(c)));
  return {
    tones: opts.tones.length === ALL.length ? [] : [...opts.tones],
    overrides: Object.fromEntries(Object.entries(opts.overrides).map(([k, m]) => [k, keep(m)]).filter(([, m]) => Object.keys(m).length)),
    simple: keep(opts.simple)
  };
}

function open(song) {
  editingId = song ? song.id : null;
  for (const f of ['title', 'artist', 'key', 'capo', 'bpm', 'body']) $(f).value = song?.[f] ?? '';
  $('lang').value = song?.lang || 'he';
  $('accidental').value = song?.accidental || '';
  opts = structuredClone({
    tones: song?.tones?.length ? song.tones : ALL,
    overrides: song?.overrides || {},
    simple: song?.simple || {},
    tracks: song?.tracks || [],
    parts: song?.parts || []
  });
  draftId = song ? null : newId();
  savedFiles = new Set([...opts.tracks, ...opts.parts].map(t => t.file));
  drawTracks(); drawParts();
  signature = ''; delete $('tones').dataset.sig;
  $('editTone').value = '1'; $('previewTone').value = '0'; $('previewSimple').checked = false;
  $('delete').hidden = !song;
  $('undo').hidden = true;
  $('picker').value = editingId || '';
  dirty = false;
  preview();
}

const canLeave = () => !dirty || confirm(I18n.t('יש שינויים שלא נשמרו. להמשיך בלי לשמור?'));

async function login() {
  status(I18n.t('מתחבר…'));
  try {
    songs = (await load()).list;
    const saved = JSON.stringify(cfg);
    write('sessionStorage', 'cfg', saved);
    write('localStorage', 'cfg', $('remember').checked ? saved : null);
    $('login').hidden = true; $('panel').hidden = false; $('logout').hidden = false;
    $('token').value = '';
    fillPicker(); open(null); status('');
  } catch (e) { status(e.message, true); }
}

$('login').onsubmit = e => {
  e.preventDefault();
  cfg = Object.fromEntries(['owner', 'repo', 'branch', 'token'].map(f => [f, $(f).value.trim()]));
  login();
};
$('logout').onclick = () => {
  if (!canLeave()) return;
  write('sessionStorage', 'cfg', null); write('localStorage', 'cfg', null);
  dirty = false; location.reload();
};
$('newBtn').onclick = () => { if (canLeave()) open(null); };
$('picker').onchange = () => {
  if (!canLeave()) { $('picker').value = editingId || ''; return; }
  open(songs.find(s => s.id === $('picker').value));
};
$('editor').oninput = e => { if (!e.target.classList.contains('nodirty')) dirty = true; preview(); };
$('editor').onchange = e => { if (!e.target.classList.contains('nodirty')) dirty = true; preview(); };
function setTones(list) { opts.tones = list; dirty = true; delete $('tones').dataset.sig; preview(); }
$('allTones').onclick = () => setTones([...ALL]);
$('noTones').onclick = () => setTones([]);

$('convert').onclick = () => {
  beforeConvert = $('body').value;
  $('body').value = Chords.fromPlain(beforeConvert, $('mirror').checked);
  $('undo').hidden = false; dirty = true; preview();
};
$('undo').onclick = () => { $('body').value = beforeConvert; $('undo').hidden = true; preview(); };

function insertChord(chord) {
  if (!chord) return;
  const t = $('body');
  t.setRangeText(`[${chord}]`, t.selectionStart, t.selectionEnd, 'end');
  t.focus(); dirty = true; preview();
}
for (const c of ['C','D','E','F','G','A','B','Am','Bm','Cm','Dm','Em','Fm','Gm','F#m','C#m','Bb','A7','D7','E7','G7']) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = c; b.onclick = () => insertChord(c);
  $('palette').append(b);
}
$('insert').onclick = () => insertChord($('custom').value.trim());
$('custom').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); insertChord($('custom').value.trim()); } };

function busy(on) { $('save').disabled = $('delete').disabled = $('picker').disabled = $('newBtn').disabled = $('trackFile').disabled = $('partFile').disabled = on; }

$('editor').onsubmit = async e => {
  e.preventDefault();
  const song = { id: songId() };
  for (const f of ['title', 'artist', 'lang', 'key', 'capo', 'bpm']) song[f] = $(f).value.trim();
  song.body = $('body').value.replace(/\r/g, '');
  song.accidental = $('accidental').value;
  Object.assign(song, cleanOptions(song.body));
  song.tracks = opts.tracks.map((t, i) => ({ name: t.name.trim() || `Track ${i + 1}`, file: t.file }));
  song.parts = opts.parts.map((t, i) => ({ name: t.name.trim() || `Part ${i + 1}`, file: t.file }));
  if (!opts.tones.length) { status(I18n.t('סמנו לפחות טון אחד, או לחצו "סמן הכול".'), true); return; }
  song.updated = new Date().toISOString();
  busy(true); status(I18n.t('שומר…'));
  try {
    await commit(list => [...list.filter(s => s.id !== song.id), song], `Save song: ${song.title}`);
    editingId = song.id; dirty = false; $('delete').hidden = false; fillPicker();
    status(I18n.t('נשמר ✓ האתר יתעדכן תוך דקה או שתיים.'));
    const keep = new Set([...song.tracks, ...song.parts].map(t => t.file));
    await removeFiles([...savedFiles].filter(f => !keep.has(f)));
    savedFiles = keep;
  } catch (err) { status(err.message, true); }
  busy(false);
};

$('delete').onclick = async () => {
  const song = songs.find(s => s.id === editingId);
  if (!song || !confirm(I18n.t('למחוק את "{title}"?', { title: song.title }))) return;
  busy(true); status(I18n.t('מוחק…'));
  try {
    await commit(list => list.filter(s => s.id !== song.id), `Delete song: ${song.title}`);
    await removeFiles([...(song.tracks || []), ...(song.parts || [])].map(t => t.file));
    editingId = null; fillPicker(); open(null); status(I18n.t('השיר נמחק ✓'));
  } catch (err) { status(err.message, true); }
  busy(false);
};

addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

// מילוי אוטומטי לפי כתובת GitHub Pages: user.github.io/repo
if (location.hostname.endsWith('.github.io')) {
  $('owner').value = location.hostname.split('.')[0];
  const first = location.pathname.split('/')[1];
  $('repo').value = first && !first.endsWith('.html') ? first : location.hostname;
}
const saved = read('sessionStorage', 'cfg') || read('localStorage', 'cfg');
if (saved) {
  try {
    cfg = JSON.parse(saved);
    for (const f of ['owner', 'repo', 'branch']) $(f).value = cfg[f];
    $('remember').checked = !!read('localStorage', 'cfg');
    login();
  } catch {}
}

const refit = () => Chords.fit($('preview'));
addEventListener('resize', refit);
document.fonts.addEventListener('loadingdone', refit);

/* בונה אקורדים: תו, סוג ובס */
const NOTES = ['C','C#','Db','D','D#','Eb','E','F','F#','Gb','G','G#','Ab','A','A#','Bb','B'];
const TYPES = [['','מז׳ור'],['m','מינור m'],['7','7'],['maj7','maj7'],['m7','m7'],['dim','מוקטן dim'],['dim7','מוקטן dim7'],
  ['°','מוקטן °'],['°7','מוקטן °7'],['m7b5','חצי מוקטן m7b5'],['ø7','חצי מוקטן ø7'],['aug','מוגדל aug'],['+','מוגדל +'],
  ['aug7','מוגדל aug7'],['7#5','7#5'],['7b5','7b5'],['7b9','7b9'],['7#9','7#9'],['mmaj7','mmaj7'],['sus2','sus2'],['sus4','sus4'],
  ['7sus4','7sus4'],['6','6'],['m6','m6'],['9','9'],['m9','m9'],['maj9','maj9'],['add9','add9'],['11','11'],['13','13'],['5','5']];
$('root').append(...NOTES.map(n => new Option(n, n)));
$('type').append(...TYPES.map(([v, label]) => new Option(I18n.t(label), v)));
$('bass').append(new Option(I18n.t('ללא'), ''), ...NOTES.map(n => new Option(n, n)));
const built = () => $('root').value + $('type').value + ($('bass').value ? '/' + $('bass').value : '');
const showBuilt = () => { $('build').textContent = I18n.t('הוסף') + ' ' + built(); };
for (const id of ['root', 'type', 'bass']) $(id).addEventListener('change', showBuilt);
$('build').onclick = () => insertChord(built());
showBuilt();

/* החלפת שפת הממשק מבקשת אישור אם יש שינויים שלא נשמרו */
window.beforeLangSwitch = () => { if (!canLeave()) return false; dirty = false; };

/* פלייבקים: העלאה מיידית של הקובץ למאגר, והרשימה נשמרת עם השיר */
const slug = s => s.normalize('NFKD').replace(/[^\x00-\x7F]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'track';
const toBase64 = f => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = () => fail(r.error);
  r.readAsDataURL(f);
});

function drawList(arr, el, empty, redraw) {
  if (!arr.length) { el.textContent = empty; return; }
  el.replaceChildren(...arr.map((tr, i) => {
    const row = document.createElement('div'); row.className = 'trackrow';
    const name = document.createElement('input'); name.value = tr.name; name.dir = 'auto';
    name.oninput = () => { tr.name = name.value; };
    name.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    const file = document.createElement('small'); file.textContent = tr.file.split('/').pop();
    const del = document.createElement('button'); del.type = 'button'; del.className = 'danger'; del.textContent = I18n.t('הסר');
    del.onclick = () => { arr.splice(i, 1); dirty = true; redraw(); };
    row.append(name, file, del);
    return row;
  }));
}
const drawTracks = () => drawList(opts.tracks, $('trackList'), I18n.t('עדיין לא הועלו פלייבקים.'), drawTracks);
const drawParts = () => drawList(opts.parts, $('partList'), I18n.t('עדיין לא הועלו תפקידים.'), drawParts);

async function removeFiles(paths) {
  for (const p of paths) {
    try {
      const f = await api(`contents/${p}?ref=${encodeURIComponent(cfg.branch)}`);
      await api(`contents/${p}`, { method: 'DELETE', body: JSON.stringify({ message: `Remove track: ${p}`, sha: f.sha, branch: cfg.branch }) });
    } catch {}
  }
}

/* העלאה מיידית של קובץ למאגר. הרשימה נשמרת עם השיר בלחיצה על "שמירה ופרסום". */
function wireUpload({ input, nameInput, statusEl, exts, badType, dir, list, redraw }) {
  const msg = (m, bad) => { statusEl.textContent = m; statusEl.className = bad ? 'bad' : ''; status(m, bad); };
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    const reset = () => { input.value = ''; };
    if (!exts.includes(ext)) { msg(I18n.t(badType), true); reset(); return; }
    if (f.size > MAX_MB * 1024 * 1024) { msg(I18n.t('הקובץ גדול מדי (עד {mb} MB).', { mb: MAX_MB }), true); reset(); return; }
    const base = f.name.replace(/\.[^.]+$/, '');
    const name = nameInput.value.trim() || base;
    const path = `${dir}/${songId()}/${Date.now().toString(36)}-${slug(base)}.${ext}`;
    busy(true); msg(`${I18n.t('מעלה…')} ${f.name} (${(f.size / 1048576).toFixed(1)} MB)`);
    try {
      await api(`contents/${path}`, { method: 'PUT', body: JSON.stringify({ message: `Add ${dir}: ${name}`, branch: cfg.branch, content: await toBase64(f) }) });
      list().push({ name, file: path });
      dirty = true; nameInput.value = ''; redraw();
      msg(`${f.name} — ${I18n.t('הקובץ הועלה ✓ זכרו ללחוץ "שמירה ופרסום".')}`);
    } catch (e) { msg(`${f.name} — ${e.message}`, true); }
    reset(); busy(false);
  };
}
wireUpload({ input: $('trackFile'), nameInput: $('trackName'), statusEl: $('trackStatus'), exts: AUDIO_EXT,
  badType: 'סוג הקובץ לא נתמך. השתמשו ב-mp3, m4a, ogg או wav.', dir: 'audio', list: () => opts.tracks, redraw: drawTracks });
wireUpload({ input: $('partFile'), nameInput: $('partName'), statusEl: $('partStatus'), exts: SCORE_EXT,
  badType: 'סוג הקובץ לא נתמך. השתמשו ב-PDF, PNG, JPG או SVG.', dir: 'scores', list: () => opts.parts, redraw: drawParts });
