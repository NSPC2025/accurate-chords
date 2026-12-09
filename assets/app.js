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

/* תפקידים ותווים: לשונית לכל תפקיד, תמונה או PDF */
const IMG = /\.(png|jpe?g|webp|svg)$/i;
const canEmbedPdf = () => !!navigator.pdfViewerEnabled && matchMedia('(pointer: fine)').matches;
function showPart(i) {
  const part = current.parts[i], url = encodeURI(part.file), view = $('partView');
  [...$('partTabs').children].forEach((b, j) => { b.classList.toggle('active', i === j); b.setAttribute('aria-selected', i === j); });
  const link = document.createElement('a');
  link.className = 'open'; link.href = url; link.target = '_blank'; link.rel = 'noopener';
  if (IMG.test(part.file)) {
    const img = new Image(); img.src = url; img.alt = part.name; img.loading = 'lazy';
    link.textContent = I18n.t('פתח במסך מלא');
    view.replaceChildren(img, document.createElement('br'), link);
  } else if (canEmbedPdf()) {
    const frame = document.createElement('iframe'); frame.src = url + '#view=FitH'; frame.title = part.name;
    link.textContent = I18n.t('פתח את הקובץ (PDF)');
    view.replaceChildren(frame, link);
  } else {
    link.className = 'open pdfbtn'; link.textContent = `${I18n.t('פתח את הקובץ (PDF)')} · ${part.name}`;
    view.replaceChildren(link);
  }
}
function setupParts() {
  const list = current.parts || [];
  $('parts').hidden = !list.length;
  $('partView').replaceChildren();
  $('partTabs').replaceChildren(...list.map((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = p.name;
    b.onclick = () => showPart(i);
    return b;
  }));
  if (list.length) showPart(0);
}

/* פלייבקים ב-Web Audio: כל הכלים מתחילים באותו רגע בדיוק, ולכן אין סחף בין הקבצים.
   המחיר: הקבצים נטענים לזיכרון בלחיצה הראשונה על נגן. */
let tracks = [], ctx = null, loaded = null, loading = false, playing = false;
let offset = 0, startedAt = 0, session = 0, uiTimer = null;
const fmt = s => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
const duration = () => Math.max(0, ...tracks.map(t => t.buffer?.duration || 0));
const position = () => playing ? Math.min(duration(), Math.max(0, offset + (ctx.currentTime - startedAt))) : offset;
const audible = t => !t.mute && (t.solo || !tracks.some(x => x.solo));

function applyAll() {
  for (const t of tracks) {
    if (t.gain) t.gain.gain.value = audible(t) ? t.vol : 0;
    t.ui.strip.classList.toggle('silent', !audible(t));
    t.ui.m.classList.toggle('on', t.mute); t.ui.m.setAttribute('aria-pressed', t.mute);
    t.ui.s.classList.toggle('on', t.solo); t.ui.s.setAttribute('aria-pressed', t.solo);
  }
}
function paintTime() {
  const d = duration();
  $('time').textContent = `${fmt(position())} / ${fmt(d)}`;
  if (d > 0 && document.activeElement !== $('seek')) $('seek').value = Math.round(position() / d * 1000);
}
function setPlayIcon(on) {
  $('playBtn').textContent = on ? '⏸' : '▶';
  $('playBtn').setAttribute('aria-label', I18n.t(on ? 'השהה' : 'נגן'));
}
function stopSources() {
  for (const t of tracks) { try { t.src?.stop(); } catch {} t.src = null; }
}
function startSources() {
  stopSources();
  const when = ctx.currentTime + 0.08; // אותו זמן התחלה לכל הכלים
  for (const t of tracks) {
    if (!t.buffer || offset >= t.buffer.duration) continue;
    const src = ctx.createBufferSource();
    src.buffer = t.buffer;
    src.connect(t.gain); src.start(when, offset); t.src = src;
  }
  startedAt = when; playing = true;
}
function pauseAll() {
  if (playing) offset = position();
  playing = false; stopSources();
  clearInterval(uiTimer); uiTimer = null;
  setPlayIcon(false); paintTime();
}
function setMixer(open) {
  $('mixer').hidden = !open;
  $('mixBtn').setAttribute('aria-expanded', open);
  $('mixBtn').classList.toggle('active', open);
}
function destroyPlayer() {
  session++; pauseAll();
  tracks.forEach(t => { try { t.gain?.disconnect(); } catch {} t.buffer = null; });
  tracks = []; loaded = null; loading = false; offset = 0;
  $('player').hidden = true; $('trackRows').replaceChildren(); setMixer(false);
  $('seek').value = 0; $('time').textContent = '0:00 / 0:00';
}
function strip(t) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const box = el('div', 'strip');
  const name = el('bdi', 'sname', t.name); name.title = t.name;
  const vol = el('input', 'fader'); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.01; vol.value = 1;
  vol.setAttribute('aria-label', `${t.name} – ${I18n.t('עוצמה')}`);
  vol.oninput = () => { t.vol = Number(vol.value); applyAll(); };
  const btns = el('div', 'btns');
  const m = el('button', 'm', 'M'); m.type = 'button'; m.title = I18n.t('השתק');
  const s = el('button', 's', 'S'); s.type = 'button'; s.title = I18n.t('סולו');
  m.onclick = () => { t.mute = !t.mute; applyAll(); };
  s.onclick = () => { t.solo = !t.solo; applyAll(); };
  btns.append(m, s); box.append(vol, btns, name);
  t.ui = { strip: box, m, s };
  return box;
}
function setupPlayer() {
  const list = current.tracks || [];
  $('player').hidden = !list.length;
  tracks = list.map(t => ({ ...t, mute: false, solo: false, vol: 1, buffer: null, gain: null, src: null }));
  $('trackRows').replaceChildren(...tracks.map(strip));
  applyAll();
}
async function loadTracks() {
  if (loaded) return loaded;
  const mine = session;
  loaded = Promise.all(tracks.map(async t => {
    const res = await fetch(encodeURI(t.file));
    if (!res.ok) throw new Error(t.file);
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
    if (mine === session) t.buffer = buffer;
  }));
  return loaded;
}
$('playBtn').onclick = async () => {
  if (!tracks.length || loading) return;
  if (playing) return pauseAll();
  // חייב להתחיל בתוך הלחיצה עצמה, אחרת דפדפני נייד חוסמים את השמע
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  if (!ctx) {
    try { ctx = new AudioContext({ sampleRate: 32000 }); } catch { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
  }
  ctx.resume();
  const mine = session;
  loading = true; $('time').textContent = I18n.t('טוען…');
  try { await loadTracks(); }
  catch { loaded = null; loading = false; $('time').textContent = I18n.t('טעינת הפלייבק נכשלה. בדקו שהקבצים קיימים.'); return; }
  loading = false;
  if (mine !== session) return;
  for (const t of tracks) if (!t.gain) { t.gain = ctx.createGain(); t.gain.connect(ctx.destination); }
  applyAll();
  if (offset >= duration() - 0.05) offset = 0;
  startSources(); setPlayIcon(true);
  clearInterval(uiTimer);
  uiTimer = setInterval(() => {
    paintTime();
    if (position() >= duration() - 0.02) { offset = 0; pauseAll(); }
  }, 200);
};
$('seek').oninput = () => {
  const d = duration(); if (!d) return;
  offset = $('seek').value / 1000 * d;
  if (playing) startSources();
  paintTime();
};
$('mixBtn').onclick = () => setMixer($('mixer').hidden);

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
    setupParts(); setupPlayer();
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
