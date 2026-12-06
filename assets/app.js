/* האתר הציבורי */
const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
let songs = [], lang = '', current = null, steps = 0, timer = null, simple = false;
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
    const info = document.createElement('div'); info.className = 'info'; info.append(t, r);
    const tags = document.createElement('div'); tags.className = 'tags'; tags.dir = 'ltr';
    for (const text of [s.key, s.lang === 'en' ? 'EN' : I18n.t('עב')]) {
      if (!text) continue;
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = text; tags.append(tag);
    }
    a.append(info, tags); li.append(a);
    return li;
  }));
  $('empty').hidden = found.length > 0;
}

function drawSong() {
  Chords.render($('sheet'), current, steps, simple);
  $('sheet').style.fontSize = size + 'px';
  Chords.fit($('sheet'));
  $('tone').value = steps;
  $('simpleBtn').classList.toggle('active', simple);
}

function stopScroll() {
  cancelAnimationFrame(timer); timer = null;
  $('scrollBtn').textContent = I18n.t('▶ גלילה');
}

$('scrollBtn').onclick = () => {
  if (timer) return stopScroll();
  $('scrollBtn').textContent = I18n.t('⏸ עצור');
  let prev = performance.now(), acc = 0;
  const tick = now => {
    acc += (now - prev) / 1000 * $('speed').value * 8; prev = now;
    if (acc >= 1) { scrollBy(0, Math.floor(acc)); acc %= 1; }
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return stopScroll();
    timer = requestAnimationFrame(tick);
  };
  timer = requestAnimationFrame(tick);
};

/* מטרונום פשוט לפי ה-BPM של השיר */
let metro = null, audio = null;
function stopMetro() { clearInterval(metro); metro = null; $('metroBtn').classList.remove('active'); }
function tick() {
  const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
  o.frequency.value = 1000;
  g.gain.setValueAtTime(.3, now); g.gain.exponentialRampToValueAtTime(.001, now + .05);
  o.connect(g); g.connect(audio.destination); o.start(now); o.stop(now + .06);
}
$('metroBtn').onclick = () => {
  if (metro) return stopMetro();
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { return; }
  tick(); metro = setInterval(tick, 60000 / Number(current.bpm));
  $('metroBtn').classList.add('active');
};

/* פלייבקים: כמה קבצי שמע מסונכרנים. הקובץ הראשון קובע את הזמן, והשאר מתיישרים אליו. */
let tracks = [], syncTimer = null;
const fmt = s => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
const master = () => tracks[0]?.audio;

function paintTime() {
  const m = master(); if (!m) return;
  const d = m.duration;
  $('time').textContent = `${fmt(m.currentTime)} / ${fmt(d)}`;
  if (Number.isFinite(d) && d > 0 && document.activeElement !== $('seek')) $('seek').value = Math.round(m.currentTime / d * 1000);
}
function pauseAll() {
  clearInterval(syncTimer); syncTimer = null;
  tracks.forEach(t => t.audio.pause());
  $('playBtn').textContent = I18n.t('▶ נגן');
}
function destroyPlayer() {
  pauseAll();
  tracks.forEach(t => { t.audio.removeAttribute('src'); t.audio.load(); });
  tracks = [];
  $('player').hidden = true; $('trackRows').replaceChildren();
  $('seek').value = 0; $('time').textContent = '0:00 / 0:00'; $('rate').value = '1';
}
function setupPlayer() {
  const list = current.tracks || [];
  $('player').hidden = !list.length;
  tracks = list.map(t => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.preservesPitch = audio.webkitPreservesPitch = true;
    audio.src = encodeURI(t.file);
    return { ...t, audio };
  });
  $('trackRows').replaceChildren(...tracks.map(t => {
    const row = document.createElement('div'); row.className = 'trackrow';
    const label = document.createElement('label'); label.className = 'check';
    const on = document.createElement('input'); on.type = 'checkbox'; on.checked = true;
    on.onchange = () => { t.audio.muted = !on.checked; };
    const name = document.createElement('bdi'); name.textContent = t.name;
    label.append(on, name);
    const vol = document.createElement('input'); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.05; vol.value = 1;
    vol.setAttribute('aria-label', I18n.t('עוצמה'));
    vol.oninput = () => { t.audio.volume = Number(vol.value); };
    row.append(label, vol);
    return row;
  }));
  if (tracks.length) {
    for (const ev of ['loadedmetadata', 'timeupdate']) master().addEventListener(ev, paintTime);
    master().addEventListener('ended', () => { pauseAll(); tracks.forEach(t => { t.audio.currentTime = 0; }); paintTime(); });
  }
}
$('playBtn').onclick = async () => {
  const m = master(); if (!m) return;
  if (!m.paused) return pauseAll();
  tracks.slice(1).forEach(t => { t.audio.currentTime = m.currentTime; });
  $('playBtn').textContent = I18n.t('⏸ השהה');
  await Promise.all(tracks.map(t => t.audio.play().catch(() => {})));
  clearInterval(syncTimer);
  syncTimer = setInterval(() => {
    tracks.slice(1).forEach(t => { if (Math.abs(t.audio.currentTime - m.currentTime) > 0.15) t.audio.currentTime = m.currentTime; });
  }, 300);
};
$('seek').oninput = () => {
  const d = master()?.duration; if (!Number.isFinite(d)) return;
  tracks.forEach(t => { t.audio.currentTime = $('seek').value / 1000 * d; });
  paintTime();
};
$('rate').onchange = () => tracks.forEach(t => { t.audio.playbackRate = Number($('rate').value); });

function route() {
  stopScroll(); stopMetro(); destroyPlayer();
  const m = location.hash.match(/^#song\/(.+)$/);
  current = m ? songs.find(s => s.id === decodeURIComponent(m[1])) : null;
  $('listView').hidden = !!current;
  $('songView').hidden = !current;
  if (current) {
    steps = 0;
    $('tone').replaceChildren(...tones().map(k => new Option(Chords.toneName(current, k), k)));
    $('songTitle').textContent = current.title;
    // כל פריט בתיבה מבודדת (bdi), כדי שעברית ואנגלית באותה שורה לא יסתדרו מחדש
    $('songMeta').replaceChildren(...[current.artist, current.key && `${I18n.t('סולם')}: ${current.key}`, current.capo && `${I18n.t('קאפו')}: ${current.capo}`, current.bpm && `BPM: ${current.bpm}`]
      .filter(Boolean).flatMap((text, i) => {
        const b = document.createElement('bdi'); b.textContent = text;
        if (!i) return [b];
        const sep = document.createElement('span'); sep.textContent = '·'; sep.setAttribute('aria-hidden', 'true');
        return [sep, b];
      }));
    $('metroBtn').hidden = !(Number(current.bpm) > 0);
    setupPlayer();
    document.title = `${current.title} · ChordBook`;
    drawSong();
    scrollTo(0, 0);
  } else {
    document.title = 'ChordBook';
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
/* הטונים שהוגדרו לשיר (רשימה ריקה = כולם). טון המקור תמיד זמין. */
function tones() {
  const allowed = current.tones;
  return Chords.order.filter(k => !k || !allowed?.length || allowed.includes(k));
}
function move(dir) {
  const list = tones();
  steps = list[(list.indexOf(steps) + dir + list.length) % list.length];
  drawSong();
}
$('up').onclick = () => move(1);
$('down').onclick = () => move(-1);
$('tone').onchange = () => { steps = Number($('tone').value); drawSong(); };
$('simpleBtn').onclick = () => { simple = !simple; drawSong(); };
$('bigger').onclick = () => { size = Math.min(32, size + 2); store.set('size', size); drawSong(); };
$('smaller').onclick = () => { size = Math.max(12, size - 2); store.set('size', size); drawSong(); };
$('toggleChords').onclick = e => {
  const off = $('sheet').classList.toggle('no-chords');
  Chords.fit($('sheet'));
  e.target.textContent = I18n.t(off ? 'הצג אקורדים' : 'הסתר אקורדים');
};
addEventListener('hashchange', route);
const refit = () => { if (current) Chords.fit($('sheet')); };
addEventListener('resize', refit);
document.fonts.addEventListener('loadingdone', refit);

fetch('data/songs.json', { cache: 'no-cache' })
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { songs = data; route(); })
  .catch(() => { $('empty').hidden = false; $('empty').textContent = I18n.t('טעינת השירים נכשלה. יש לפתוח את האתר דרך GitHub Pages או שרת מקומי.'); });

/* כניסה נסתרת לניהול: 5 לחיצות מהירות על השם בתחתית העמוד */
let taps = 0, tapTimer = null;
$('mark').onclick = () => {
  clearTimeout(tapTimer);
  if (++taps === 5) { taps = 0; location.href = 'admin.html'; return; }
  tapTimer = setTimeout(() => { taps = 0; }, 800);
};
