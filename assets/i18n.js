/* שפת הממשק: עברית / English. מילון לפי הטקסט העברי המקורי. */
const I18n = (() => {
  const EN = {
    // אתר
    'מצב כהה / בהיר': 'Dark / light mode',
    'אקורדים לשירים בעברית ובאנגלית': 'Chords for Hebrew and English songs',
    'בוחרים שיר, מתאימים טון ומנגנים.': 'Pick a song, set the key, and play.',
    'חיפוש שיר, אמן או מילים…': 'Search song, artist or lyrics…',
    'חיפוש': 'Search',
    'הכול': 'All',
    'עברית': 'Hebrew',
    'עב': 'HE',
    'לא נמצאו שירים.': 'No songs found.',
    '→ לכל השירים': '← All songs',
    'טון': 'Transpose',
    'בחירת טון': 'Choose key',
    'מקור': 'Original',
    'גופן': 'Font',
    'א−': 'A−',
    'א+': 'A+',
    'הסתר אקורדים': 'Hide chords',
    'הצג אקורדים': 'Show chords',
    'אקורדים פשוטים': 'Simple chords',
    '▶ גלילה': '▶ Auto-scroll',
    '⏸ עצור': '⏸ Stop',
    'מהירות': 'Speed',
    '♩ מטרונום': '♩ Metronome',
    'הדפסה': 'Print',
    'סולם': 'Key',
    'קאפו': 'Capo',
    'טעינת השירים נכשלה. יש לפתוח את האתר דרך GitHub Pages או שרת מקומי.': 'Failed to load songs. Open the site through GitHub Pages or a local server.',
    // ניהול
    'ChordBook · ניהול': 'ChordBook · Admin',
    'לאתר': 'To site',
    'התנתקות': 'Log out',
    'כניסת מנהל': 'Admin login',
    'שם משתמש ב-GitHub': 'GitHub username',
    'שם המאגר (repository)': 'Repository name',
    'ענף (branch)': 'Branch',
    'Token אישי': 'Personal token',
    'זכור אותי במחשב הזה': 'Remember me on this computer',
    'כניסה': 'Log in',
    'בחירת שיר': 'Choose song',
    '+ שיר חדש': '+ New song',
    'שם השיר': 'Song title',
    'אמן': 'Artist',
    'שפה': 'Language',
    'אפשר להדביק שיר שהאקורדים בו כתובים מעל המילים וללחוץ "המרה", או לעמוד במקום הרצוי בטקסט וללחוץ על אקורד. שורה שמסתיימת בנקודתיים (למשל "פזמון:") תוצג ככותרת.':
      'Paste a song with the chords written above the lyrics and press "Convert", or place the cursor in the text and press a chord. A line ending with a colon (e.g. "Chorus:") is shown as a heading.',
    'המרה: אקורדים מעל מילים': 'Convert: chords above lyrics',
    'ביטול ההמרה': 'Undo conversion',
    'קרא שורות אקורדים בעברית מימין לשמאל': 'Read Hebrew chord lines right-to-left',
    'אקורד אחר': 'Other chord',
    'הוסף אקורד': 'Add chord',
    'בונה אקורדים (מוקטן, מוגדל ועוד)': 'Chord builder (diminished, augmented, etc.)',
    'תו': 'Note',
    'סוג': 'Type',
    'בס': 'Bass',
    'ללא': 'None',
    'הוסף': 'Add',
    '[Am]מילות השיר [G]כאן': '[Am]Song lyrics [G]here',
    'טרנספוזיציה ואקורדים': 'Transposition and chords',
    'כתיבת חצאי טונים': 'Accidentals',
    'אוטומטי (לפי האקורד המקורי)': 'Automatic (follow the original chord)',
    'דיאז (A#)': 'Sharps (A#)',
    'במול (Bb)': 'Flats (Bb)',
    'טונים שיוצעו לגולשים': 'Keys offered to visitors',
    'טון המקור תמיד זמין. אם הכול מסומן, כל הטונים זמינים.': 'The original key is always available. If everything is checked, all keys are available.',
    'סמן הכול': 'Select all',
    'נקה הכול': 'Clear all',
    'עריכה ידנית לפי טון': 'Manual edit per key',
    'טון לעריכה': 'Key to edit',
    'שדה ריק = החישוב האוטומטי (מוצג באפור).': 'Empty field = automatic calculation (shown in gray).',
    'ההחלפה בטון המקור. היא עוברת טרנספוזיציה יחד עם השיר. בטון שערכת ידנית, הגרסה הפשוטה נגזרת מהעריכה. כדי להשמיט אקורד בכל השיר כתבו מקף (-). כדי להשמיט רק במקום מסוים כתבו בטקסט [~G].':
      'The replacement applies in the original key and is transposed with the song. In a manually edited key, the simple version is derived from your edit. To omit a chord everywhere in the song, type a dash (-). To omit it in one place only, write [~G] in the text.',
    'תצוגה מקדימה': 'Preview',
    'שמירה ופרסום': 'Save and publish',
    'מחיקת השיר': 'Delete song',
    'פלייבק': 'Backing tracks',
    'נגן': 'Play',
    'השהה': 'Pause',
    'מיקסר': 'Mixer',
    'השתק': 'Mute',
    'סולו': 'Solo',
    'מיקום': 'Position',
    'טוען…': 'Loading…',
    'טעינת הפלייבק נכשלה. בדקו שהקבצים קיימים.': 'Failed to load the backing tracks. Check that the files exist.',
    'עוצמה': 'Volume',
    'פלייבקים (קבצי שמע)': 'Backing tracks (audio files)',
    'מעלים קובץ לכל כלי (למשל "תופים" או "גיטרה בס"). הגולש יכול להשתיק או להנמיך כל כלי בנפרד. הקבצים מתנגנים יחד, ולכן כדאי שיהיו באותו אורך ובאותה נקודת התחלה. פורמטים: mp3, m4a, ogg, wav. עד 25MB לקובץ.':
      'Upload one file per instrument (e.g. "Drums" or "Bass guitar"). Visitors can mute or lower each instrument separately. The files play together, so they should have the same length and start point. Formats: mp3, m4a, ogg, wav. Up to 25MB per file.',
    'שם הכלי': 'Instrument name',
    'גיטרה בס': 'Bass guitar',
    'קובץ שמע': 'Audio file',
    'הסר': 'Remove',
    'עדיין לא הועלו פלייבקים.': 'No backing tracks uploaded yet.',
    'מעלה…': 'Uploading…',
    'סוג הקובץ לא נתמך. השתמשו ב-mp3, m4a, ogg או wav.': 'Unsupported file type. Use mp3, m4a, ogg or wav.',
    'הקובץ גדול מדי (עד {mb} MB).': 'The file is too large (up to {mb} MB).',
    'הקובץ הועלה ✓ זכרו ללחוץ "שמירה ופרסום".': 'File uploaded ✓ Remember to press "Save and publish".',
    'החיבור ל-GitHub נכשל. בדקו את החיבור לאינטרנט, או נסו קובץ קטן יותר.': 'The connection to GitHub failed. Check your internet connection, or try a smaller file.',
    'תפקידים ותווים': 'Parts and notation',
    'פתח במסך מלא': 'Open full size',
    'פתח את הקובץ (PDF)': 'Open file (PDF)',
    'תווים או תפקידים שכתבת בתוכנת תווים או הוצאת בשמיעה (למשל גיטרה, בס, קלידים). מייצאים מהתוכנה כ-PDF או כתמונה (PNG, JPG, SVG) ומעלים כאן. באתר כל תפקיד מוצג בלשונית משלו. התווים מוצגים בסולם שבו נכתבו, בלי טרנספוזיציה. עד 25MB לקובץ.':
      'Notation or parts you wrote in notation software or transcribed by ear (e.g. guitar, bass, keys). Export from the software as PDF or an image (PNG, JPG, SVG) and upload here. On the site each part appears in its own tab. Notation is shown in the key it was written in, without transposition. Up to 25MB per file.',
    'שם התפקיד': 'Part name',
    'גיטרה': 'Guitar',
    'קובץ תווים': 'Notation file',
    'עדיין לא הועלו תפקידים.': 'No parts uploaded yet.',
    'סוג הקובץ לא נתמך. השתמשו ב-PDF, PNG, JPG או SVG.': 'Unsupported file type. Use PDF, PNG, JPG or SVG.',
    // הודעות דינמיות
    'ה-Token שגוי או שפג תוקפו.': 'The token is wrong or has expired.',
    'אין הרשאה. ודאו של-Token יש Contents: Read and write.': 'No permission. Make sure the token has Contents: Read and write.',
    'לא נמצא. בדקו שם משתמש, מאגר, ענף והרשאות ה-Token.': 'Not found. Check the username, repository, branch and token permissions.',
    'הקובץ השתנה בינתיים. נסו לשמור שוב.': 'The file changed in the meantime. Try saving again.',
    'שגיאת GitHub ({code})': 'GitHub error ({code})',
    '— בחירת שיר לעריכה —': '— Choose a song to edit —',
    'עדיין אין אקורדים בשיר.': 'There are no chords in this song yet.',
    'יש שינויים שלא נשמרו. להמשיך בלי לשמור?': 'You have unsaved changes. Continue without saving?',
    'מתחבר…': 'Connecting…',
    'סמנו לפחות טון אחד, או לחצו "סמן הכול".': 'Select at least one key, or press "Select all".',
    'שומר…': 'Saving…',
    'נשמר ✓ האתר יתעדכן תוך דקה או שתיים.': 'Saved ✓ The site will update within a minute or two.',
    'מוחק…': 'Deleting…',
    'השיר נמחק ✓': 'Song deleted ✓',
    'למחוק את "{title}"?': 'Delete "{title}"?',
    'מז׳ור': 'Major',
    'מינור m': 'Minor m',
    'מוקטן dim': 'Diminished dim',
    'מוקטן dim7': 'Diminished dim7',
    'מוקטן °': 'Diminished °',
    'מוקטן °7': 'Diminished °7',
    'חצי מוקטן m7b5': 'Half-diminished m7b5',
    'חצי מוקטן ø7': 'Half-diminished ø7',
    'מוגדל aug': 'Augmented aug',
    'מוגדל +': 'Augmented +',
    'מוגדל aug7': 'Augmented aug7'
  };

  const norm = s => s.replace(/\s+/g, ' ').trim();
  const T = new Map(Object.entries(EN).map(([k, v]) => [norm(k), v]));
  let saved = null;
  try { saved = localStorage.getItem('ui'); } catch {}
  const ui = saved || ((navigator.language || 'he').toLowerCase().startsWith('he') ? 'he' : 'en');

  function t(he, vars) {
    let s = ui === 'en' ? (T.get(norm(he)) ?? he) : he;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  }

  function apply(root) {
    document.documentElement.lang = ui;
    document.documentElement.dir = ui === 'en' ? 'ltr' : 'rtl';
    const btn = document.getElementById('langBtn');
    if (btn) {
      btn.textContent = ui === 'en' ? 'עב' : 'EN';
      btn.title = ui === 'en' ? 'עברית' : 'English';
      btn.onclick = () => {
        if (window.beforeLangSwitch && window.beforeLangSwitch() === false) return;
        try { localStorage.setItem('ui', ui === 'en' ? 'he' : 'en'); } catch {}
        location.reload();
      };
    }
    if (ui !== 'en') return;
    document.title = t(document.title);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) continue;
      const en = T.get(norm(n.nodeValue));
      if (en) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), () => en);
    }
    for (const el of root.querySelectorAll('[placeholder],[title],[aria-label]'))
      for (const a of ['placeholder', 'title', 'aria-label']) {
        const v = el.getAttribute(a), en = v && T.get(norm(v));
        if (en && el.id !== 'langBtn') el.setAttribute(a, en);
      }
  }

  return { ui, t, apply };
})();
document.addEventListener('DOMContentLoaded', () => I18n.apply(document.body));
if (document.readyState !== 'loading') I18n.apply(document.body);
