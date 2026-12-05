/* מנוע האקורדים: פענוח, טרנספוזיציה, המרה ותצוגה */
const Chords = (() => {
  const SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const FLAT  = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
  const CHORD = /^\(?[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|\d|[#b+\-°ø]|\([^()]*\))*(?:\/[A-G][#b]?)?\)?$/;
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

  function transpose(chord, n) {
    if (!n || !CHORD.test(chord)) return chord;
    return chord.replace(/(^\(?|\/)([A-G][#b]?)/g, (_, p, note) => p + shiftNote(note, n));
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
  function render(target, body, lang, steps = 0) {
    target.replaceChildren();
    target.dir = lang === 'en' ? 'ltr' : 'rtl';
    for (const line of (body || '').replace(/\r/g, '').split('\n')) {
      if (!line.trim()) { target.append(el('div', 'gap')); continue; }
      if (isHeading(line)) { target.append(el('div', 'heading', line.trim())); continue; }
      const parts = line.split(/\[([^\[\]]*)\]/); // טקסט, אקורד, טקסט…
      const hasChords = parts.length > 1;
      const lyricsOnly = parts.filter((_, i) => i % 2 === 0).join('');
      if (hasChords && !lyricsOnly.trim()) {
        const row = el('div', 'line chord-only');
        row.dir = 'ltr';
        parts.filter((_, i) => i % 2).forEach(c => row.append(el('span', 'chord', transpose(c, steps))));
        target.append(row);
        continue;
      }
      const row = el('div', hasChords ? 'line with-chords' : 'line');
      let word = null;
      const add = (chord, text) => {
        if (!word) { word = el('span', 'word'); row.append(word); }
        const seg = el('span', 'seg');
        if (hasChords) {
          const c = el('span', chord ? 'chord' : 'chord none', chord ? transpose(chord, steps) : ' ');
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
  }

  return { transpose, isChordLine, fromPlain, render };
})();
