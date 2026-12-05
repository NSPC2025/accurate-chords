/* דף הניהול: קריאה וכתיבה של data/songs.json דרך GitHub API */
const $ = id => document.getElementById(id);
const PATH = 'data/songs.json';
let cfg = null, songs = [], editingId = null, beforeConvert = null, dirty = false;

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
  });
  if (!r.ok) {
    const hints = {
      401: 'ה-Token שגוי או שפג תוקפו.',
      403: 'אין הרשאה. ודאו של-Token יש Contents: Read and write.',
      404: 'לא נמצא. בדקו שם משתמש, מאגר, ענף והרשאות ה-Token.',
      409: 'הקובץ השתנה בינתיים. נסו לשמור שוב.'
    };
    throw new Error(hints[r.status] || `שגיאת GitHub (${r.status})`);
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
  const first = new Option('— בחירת שיר לעריכה —', '');
  const rest = [...songs].sort((a, b) => a.title.localeCompare(b.title, 'he'))
    .map(s => new Option(s.artist ? `${s.title} – ${s.artist}` : s.title, s.id));
  $('picker').replaceChildren(first, ...rest);
  $('picker').value = editingId || '';
}

function preview() {
  $('body').dir = $('lang').value === 'en' ? 'ltr' : 'rtl';
  Chords.render($('preview'), $('body').value, $('lang').value);
}

function open(song) {
  editingId = song ? song.id : null;
  for (const f of ['title', 'artist', 'key', 'capo', 'body']) $(f).value = song?.[f] ?? '';
  $('lang').value = song?.lang || 'he';
  $('delete').hidden = !song;
  $('undo').hidden = true;
  $('picker').value = editingId || '';
  dirty = false;
  preview();
}

const canLeave = () => !dirty || confirm('יש שינויים שלא נשמרו. להמשיך בלי לשמור?');

async function login() {
  status('מתחבר…');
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
$('editor').oninput = () => { dirty = true; preview(); };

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

function busy(on) { $('save').disabled = $('delete').disabled = $('picker').disabled = $('newBtn').disabled = on; }

$('editor').onsubmit = async e => {
  e.preventDefault();
  const song = { id: editingId || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` };
  for (const f of ['title', 'artist', 'lang', 'key', 'capo']) song[f] = $(f).value.trim();
  song.body = $('body').value.replace(/\r/g, '');
  song.updated = new Date().toISOString();
  busy(true); status('שומר…');
  try {
    await commit(list => [...list.filter(s => s.id !== song.id), song], `Save song: ${song.title}`);
    editingId = song.id; dirty = false; $('delete').hidden = false; fillPicker();
    status('נשמר ✓ האתר יתעדכן תוך דקה או שתיים.');
  } catch (err) { status(err.message, true); }
  busy(false);
};

$('delete').onclick = async () => {
  const song = songs.find(s => s.id === editingId);
  if (!song || !confirm(`למחוק את "${song.title}"?`)) return;
  busy(true); status('מוחק…');
  try {
    await commit(list => list.filter(s => s.id !== song.id), `Delete song: ${song.title}`);
    editingId = null; fillPicker(); open(null); status('השיר נמחק ✓');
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
