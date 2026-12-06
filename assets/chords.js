/* מנוע האקורדים: פענוח, טרנספוזיציה, המרה ותצוגה */
const Chords = (() => {
  const SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const FLAT  = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
  const CHORD = /^\(?[A-G][#b♯♭]?(?:maj|min|dim|aug|sus|add|m|M|o(?=\d)|\d|[#b♯♭+\-°ºøØΔ△^]|\([^()]*\))*(?:\/[A-G][#b♯♭]?)?\)?$/;
  const FILLER = /^(?:\||\|\||-|–|\/|%|N\.?C\.?|\(?[xX×]\d+\)?|\(?\d+[xX×]\)?)$/;

  function shiftNote(note, n) {
    let i = SHARP.indexOf(note);
    const flat = i < 0;
    if (flat) i = FLAT.indexOf(note);
    if (i < 0) { // E#, Fb, B#, Cb
      i = SHARP.indexOf(note[0]) + (note[1] === '#' ? 1 : -1);
    }
    return (flat ? FLAT : SHARP)[(((i + n) % 12) + 12) % 12];
  }

  /* acc: '' אוטומטי, 'sharp' דיאזים, 'flat' במולים */
  function transpose(chord, n, acc) {
    if ((!n && !acc) || !CHORD.test(chord)) return chord;
    return chord.replace(/(^\(?|\/)([A-G][#b♯♭]?)/g, (_, p, raw) => {
      const note = raw.replace('♯', '#').replace('♭', 'b');
      let out = n ? shiftNote(note, n) : note;
      const list = acc === 'sharp' ? FLAT : acc === 'flat' ? SHARP : null;
      if (list && out.length > 1 && list.includes(out)) out = (acc === 'sharp' ? SHARP : FLAT)[list.indexOf(out)];
      return p + out;
    });
  }

  function simplify(chord) {
    if (!CHORD.test(chord)) return chord;
    const m = chord.replace(/^\(|\)$/g, '').match(/^([A-G][#b♯♭]?)([^\/]*)/);
    const q = m[2];
    if (/^(dim|[°ºøØ]|o\d)|^m(in)?7?\(?[b♭-]5/.test(q)) return m[1] + 'dim';
    if (/^(aug|\+)|^7?\(?[#♯+]5/.test(q)) return m[1] + 'aug';
    return m[1] + (/^(min|m(?!aj)|-)/.test(q) ? 'm' : '');
  }

  const OMIT = '-'; // סימון "להשמיט מהגרסה הפשוטה"

  const norm = n => ((n % 12) + 12) % 12;
  const signed = k => k > 6 ? k - 12 : k;

  /* שם הטון לתצוגה: "+2 (Bm)" */
  function toneName(song, k) {
    const s = signed(k);
    const label = k ? (s > 0 ? '+' + s : String(s)) : I18n.t('מקור');
    return song.key ? `${label} (${transpose(song.key, s, song.accidental)})` : label;
  }
  const order = [7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6]; // מ-5- עד 6+

  /* האקורד שיוצג, לפי הגדרות השיר: עריכה ידנית קודמת לחישוב האוטומטי */
  function resolve(mark, song, steps, simple) {
    // [~G] מושמט במקום הזה בגרסה הפשוטה; "-" בטבלה משמיט את האקורד בכל השיר
    const chord = mark.replace(/^~/, '');
    if (simple && (mark !== chord || song.simple?.[chord] === '-')) return '';
    if (simple && song.simple?.[chord] === OMIT) return '';
    const manual = song.overrides?.[norm(steps)]?.[chord];
    if (norm(steps) && manual) return simple ? simplify(manual) : manual;
    const base = simple ? (song.simple?.[chord] || simplify(chord)) : chord;
    return transpose(base, steps, song.accidental);
  }

  function list(body) {
    return [...new Set([...(body || '').matchAll(/\[([^\[\]]*)\]/g)].map(m => m[1].replace(/^~/, '')).filter(c => CHORD.test(c)))];
  }

  function isChordLine(line) {
    const t = line.trim().split(/\s+/).filter(Boolean);
    return t.length > 0 && t.some(x => CHORD.test(x)) && t.every(x => CHORD.test(x) || FILLER.test(x));
  }

  /* ממיר טקסט "אקורדים מעל המילים" לפורמט [Am]מילים.
     mirrored=true: שורת האקורדים נקראת כפי שהיא נראית בתיבה מימין לשמאל. */
  function fromPlain(text, mirrored) {
    const lines = text.replace(/\r/g, '').replace(/\t/g, '    ').split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!isChordLine(line)) { out.push(line); continue; }
      const lyric = lines[i + 1];
      const hasLyric = lyric !== undefined && lyric.trim() && !isChordLine(lyric)
        && !lyric.includes('[') && !isHeading(lyric);
      if (!hasLyric) {
        out.push(line.trim().split(/\s+/).map(c => `[${c}]`).join(' '));
        continue;
      }
      const flip = mirrored && /[֐-׿]/.test(lyric);
      const lead = line.length - line.trimStart().length;
      const end = line.trimEnd().length;
      const found = [...line.matchAll(/\S+/g)].map(m => ({
        chord: m[0],
        pos: flip ? lead + end - (m.index + m[0].length) : m.index
      })).sort((a, b) => a.pos - b.pos);
      let result = '', last = 0;
      const padded = lyric.padEnd(found[found.length - 1].pos);
      for (const f of found) {
        result += padded.slice(last, f.pos) + `[${f.chord}]`;
        last = f.pos;
      }
      out.push(result + padded.slice(last));
      i++;
    }
    return out.join('\n');
  }

  function isHeading(line) {
    return !line.includes('[') && /^\s*[^:]{1,30}:\s*$/.test(line);
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  /* מצייר שיר לתוך אלמנט. כל התוכן מוכנס כטקסט בלבד (בטוח מהזרקת HTML). */
  function render(target, song, steps = 0, simple = false) {
    const { body, lang } = song;
    const show = c => resolve(c, song, steps, simple);
    target.replaceChildren();
    target.dir = lang === 'en' ? 'ltr' : 'rtl';
    for (const line of (body || '').replace(/\r/g, '').split('\n')) {
      if (!line.trim()) { target.append(el('div', 'gap')); continue; }
      if (isHeading(line)) { target.append(el('div', 'heading', line.trim())); continue; }
      const parts = line.split(/\[([^\[\]]*)\]/); // טקסט, אקורד, טקסט…
      const marked = parts.length > 1;
      const hasChords = parts.some((c, i) => i % 2 && show(c)); // יש אקורד שנשאר להצגה
      const lyricsOnly = parts.filter((_, i) => i % 2 === 0).join('');
      if (marked && !lyricsOnly.trim()) {
        if (!hasChords) continue;
        const row = el('div', 'line chord-only');
        row.dir = 'ltr';
        parts.filter((_, i) => i % 2).map(show).filter(Boolean).forEach(c => row.append(el('span', 'chord', c)));
        target.append(row);
        continue;
      }
      const row = el('div', hasChords ? 'line with-chords' : 'line');
      let word = null;
      const add = (chord, text) => {
        if (!text && !(chord && show(chord))) return;
        if (!word) { word = el('span', 'word'); row.append(word); }
        const seg = el('span', 'seg');
        if (hasChords) {
          const name = chord ? show(chord) : '';
          const c = el('span', name ? 'chord' : 'chord none', name || ' ');
          c.dir = 'ltr';
          seg.append(c);
        }
        seg.append(el('span', 'lyric', text || ' '));
        word.append(seg);
      };
      for (let i = 0; i < parts.length; i += 2) {
        let chord = i ? parts[i - 1] : '';
        for (const token of parts[i].split(/(\s+)/)) {
          if (!token) continue;
          if (/^\s+$/.test(token)) {
            if (chord) { add(chord, ''); chord = ''; }
            row.append(document.createTextNode(' '));
            word = null;
          } else { add(chord, token); chord = ''; }
        }
        if (chord) add(chord, '');
      }
      target.append(row);
    }
    fit(target);
  }

  /* האקורדים מרחפים מעל המילים והטקסט לעולם לא זז.
     כששני אקורדים עומדים להתנגש, האקורד השני מוזז מעט הצידה. */
  function fit(target) {
    const rtl = target.dir === 'rtl';
    for (const row of target.querySelectorAll('.line.with-chords')) {
      const chords = [...row.querySelectorAll('.chord:not(.none)')];
      for (const c of chords) { c.style.transform = ''; c.parentNode.style.minWidth = ''; }
      let prev = null;
      for (const c of chords) {
        if (!c.offsetWidth) continue; // מוסתר
        let box = c.getBoundingClientRect();
        if (prev) {
          const p = prev.getBoundingClientRect();
          const gap = parseFloat(getComputedStyle(c).fontSize) * 0.35;
          const overlap = rtl ? box.right - (p.left - gap) : p.right + gap - box.left;
          if (Math.abs(p.top - box.top) < 4 && overlap > 0) {
            c.style.transform = `translateX(${rtl ? -overlap : overlap}px)`;
            box = c.getBoundingClientRect();
          }
        }
        const edge = row.getBoundingClientRect();
        // חריגה מקצה השורה: רק אז מרחיבים את המקום, כדי שהאקורד לא ייחתך
        const out = rtl ? edge.left - box.left : box.right - edge.right;
        if (out > 12) c.parentNode.style.minWidth = box.width + 'px';
        prev = c;
      }
    }
  }

  return { fit, transpose, simplify, resolve, list, norm, signed, toneName, order, isChordLine, fromPlain, render };
})();
