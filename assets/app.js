/* האתר הציבורי */
const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
let songs = [], lang = '', current = null, steps = 0, timer = null;
let size = Number(store.get('size')) || 18;

if (store.get('theme')) document.documentElement.dataset.theme = store.get('theme');
$('themeBtn').onclick = () => {
  const dark = document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'light' : 'dark';
  store.set('theme', document.documentElement.dataset.theme);
};

function drawList() {
  const q = $('search').value.trim().toLowerCase();
  const found = songs
    .filter(s => !lang || s.lang === lang)
    .filter(s => `${s.title} ${s.artist} ${(s.body || '').replace(/\[[^\]]*\]/g, '')}`.toLowerCase().includes(q))
    .sort((a, b) => a.title.localeCompare(b.title, 'he'));
  $('songList').replaceChildren(...found.map(s => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#song/' + encodeURIComponent(s.id);
    const t = document.createElement('strong'); t.textContent = s.title; t.dir = 'auto';
    const r = document.createElement('span'); r.textContent = s.artist || ''; r.dir = 'auto';
    a.append(t, r); li.append(a);
    return li;
  }));
  $('empty').hidden = found.length > 0;
}

function drawSong() {
  Chords.render($('sheet'), current.body, current.lang, steps);
  $('sheet').style.fontSize = size + 'px';
  $('steps').textContent = steps > 0 ? '+' + steps : steps;
}

function stopScroll() {
  cancelAnimationFrame(timer); timer = null;
  $('scrollBtn').textContent = '▶ גלילה';
}

$('scrollBtn').onclick = () => {
  if (timer) return stopScroll();
  $('scrollBtn').textContent = '⏸ עצור';
  let prev = performance.now(), acc = 0;
  const tick = now => {
    acc += (now - prev) / 1000 * $('speed').value * 8; prev = now;
    if (acc >= 1) { scrollBy(0, Math.floor(acc)); acc %= 1; }
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return stopScroll();
    timer = requestAnimationFrame(tick);
  };
  timer = requestAnimationFrame(tick);
};

function route() {
  stopScroll();
  const m = location.hash.match(/^#song\/(.+)$/);
  current = m ? songs.find(s => s.id === decodeURIComponent(m[1])) : null;
  $('listView').hidden = !!current;
  $('songView').hidden = !current;
  if (current) {
    steps = 0;
    $('songTitle').textContent = current.title;
    $('songMeta').textContent = [current.artist, current.key && `סולם: ${current.key}`, current.capo && `קאפו: ${current.capo}`].filter(Boolean).join(' · ');
    document.title = current.title;
    drawSong();
    scrollTo(0, 0);
  } else {
    document.title = 'האקורדים שלי';
    drawList();
  }
}

$('search').oninput = drawList;
$('filters').onclick = e => {
  if (e.target.dataset.lang === undefined) return;
  lang = e.target.dataset.lang;
  [...$('filters').children].forEach(b => b.classList.toggle('active', b === e.target));
  drawList();
};
$('up').onclick = () => { steps = (steps + 1) % 12; drawSong(); };
$('down').onclick = () => { steps = (steps - 1) % 12; drawSong(); };
$('bigger').onclick = () => { size = Math.min(32, size + 2); store.set('size', size); drawSong(); };
$('smaller').onclick = () => { size = Math.max(12, size - 2); store.set('size', size); drawSong(); };
$('toggleChords').onclick = e => {
  const off = $('sheet').classList.toggle('no-chords');
  e.target.textContent = off ? 'הצג אקורדים' : 'הסתר אקורדים';
};
addEventListener('hashchange', route);

fetch('data/songs.json', { cache: 'no-cache' })
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { songs = data; route(); })
  .catch(() => { $('empty').hidden = false; $('empty').textContent = 'טעינת השירים נכשלה. יש לפתוח את האתר דרך GitHub Pages או שרת מקומי.'; });
