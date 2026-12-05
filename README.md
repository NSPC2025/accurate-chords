# 🎸 האקורדים שלי

אתר אקורדים לשירים בעברית ובאנגלית, שרץ על GitHub Pages בלי שרת.

## התקנה

1. **יצירת מאגר:** ב-GitHub לחצו New repository, תנו שם (למשל `chords`), בחרו **Public** ולחצו Create.
2. **העלאת הקבצים:** חלצו את ה-ZIP. במאגר לחצו **uploading an existing file** (או Add file ← Upload files), גררו את **תוכן** התיקייה `chords-site` (כולל התיקיות `assets` ו-`data`) ולחצו Commit changes. הקובץ `index.html` צריך להיות בשורש המאגר.
3. **הפעלת האתר:** Settings ← Pages ← Source: **Deploy from a branch** ← Branch: `main`, תיקייה `/ (root)` ← Save.
4. לאחר דקה או שתיים האתר יהיה בכתובת `https://USERNAME.github.io/chords/`

## יצירת Token לניהול

1. ב-GitHub: תמונת הפרופיל ← Settings ← Developer settings ← Personal access tokens ← **Fine-grained tokens** ← Generate new token.
2. Repository access: **Only select repositories** ← בחרו רק את המאגר של האתר.
3. Permissions ← Repository permissions ← **Contents: Read and write**.
4. קבעו תאריך תפוגה, צרו את ה-Token והעתיקו אותו (הוא מוצג פעם אחת).

היכנסו ל-`https://USERNAME.github.io/chords/admin.html` והזינו את הפרטים.

## הוספת שיר

- הדביקו שיר עם אקורדים מעל המילים ולחצו **המרה**. אם בעברית סדר האקורדים יצא הפוך: לחצו "ביטול ההמרה", שנו את הסימון "מימין לשמאל" והמירו שוב.
- או כתבו ישירות: `[Am]בוקר חדש [F]עולה`
- שורה כמו `פזמון:` תוצג ככותרת.
- לחצו **שמירה ופרסום**. כל שמירה היא commit, כך שיש היסטוריה מלאה.

## טרנספוזיציה ואקורדים (לכל שיר)

- **דיאז / במול:** כתיבת חצאי הטונים.
- **טונים לגולשים:** רק הטונים המסומנים יוצעו (טון המקור תמיד).
- **עריכה ידנית:** החלפת אקורד מסוים בטון מסוים.
- **אקורדים פשוטים:** מה יוצג כשהגולש לוחץ על הכפתור.

## אבטחה

- דף הניהול גלוי לכולם, אבל אי אפשר לשמור בלי Token תקף.
- אל תכניסו את ה-Token לאף קובץ במאגר.
- סמנו "זכור אותי" רק במחשב אישי. כל האתרים תחת אותו `USERNAME.github.io` חולקים את אחסון הדפדפן.
- אם ה-Token דלף, מחקו אותו מיד בהגדרות GitHub.

## זכויות יוצרים

מילות שירים מוגנות לרוב בזכויות יוצרים. לפני פרסום פומבי ודאו שמותר לכם לפרסם אותן.

## הרצה מקומית

    python3 -m http.server

ואז לפתוח `http://localhost:8000`

## מבנה הקבצים

| קובץ | תפקיד |
|---|---|
| `index.html` | האתר: רשימה, חיפוש ותצוגת שיר |
| `admin.html` | דף הניהול |
| `assets/chords.js` | המרה, טרנספוזיציה ותצוגה |
| `assets/app.js` | לוגיקת האתר |
| `assets/admin.js` | שמירה דרך GitHub API |
| `assets/style.css` | עיצוב |
| `data/songs.json` | כל השירים |
