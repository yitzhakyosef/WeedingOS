# WeddingOS

מערכת ניהול חתונה בעברית וב־RTL: אורחים, אולמות, ספקים, תקציב, תשלומים, משימות, תאריכים, מסמכים והחלטות.

## מה כלול

- ממשק רספונסיבי עם בסיס טיפוגרפי קריא של 16px ויעדי לחיצה נגישים.
- קלט, תצוגה וייצוא תאריכים בפורמט `DD/MM/YYYY`.
- ייבוא אורחים מקובצי `.xlsx` או `.csv`, כולל תצוגה מקדימה ובדיקת שגיאות.
- עמודות נפרדות לשם פרטי, שם משפחה, שיוך למשפחה, קבוצה וצד.
- תבנית Excel להורדה מתוך מסך האורחים; טלפונים ניתנים להשלמה ידנית לאחר הייבוא.
- Next.js 16 ו־React 19, מותאמים לפריסה ב־Vercel.
- PostgreSQL ו־Storage של Supabase; הסכימה נשמרת כמיגרציה ב־`supabase/migrations`.
- גישת production מוגנת ב־HTTP Basic Auth. פריסה ב־Vercel נשארת סגורה עם `503` אם לא הוגדרה סיסמה.

## הרצה מקומית

דרישות: Node.js 22.13 ומעלה, npm, ופרויקט Supabase שהמיגרציה הוחלה עליו.

```bash
npm install
copy .env.example .env.local
npm run dev
```

יש למלא ב־`.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
SUPABASE_STORAGE_BUCKET=wedding-documents
WEDDINGOS_ACCESS_USER=wedding
WEDDINGOS_ACCESS_PASSWORD=סיסמה-ארוכה-ואקראית
```

`SUPABASE_SECRET_KEY` הוא סוד שרת בעל הרשאות גבוהות. אין להכניס אותו לקוד, ל־Git, לדפדפן או לצ׳אט. משתני `.env` מוחרגים מ־Git; רק `.env.example` מתועד.

## הקמת Supabase

1. צרו פרויקט Supabase חדש, רצוי באזור אירופי קרוב (למשל Frankfurt).
2. התקינו את Supabase CLI והתחברו לפרויקט.
3. מהרמה הראשית של הפרויקט הריצו:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

הפקודה מחילה את [המיגרציה](./supabase/migrations/202608110001_initial.sql), מפעילה RLS על הטבלאות ויוצרת bucket פרטי בשם `wedding-documents`. לחלופין, בהקמה חד־פעמית אפשר להריץ את הקובץ ב־SQL Editor, אבל לאחר מכן מומלץ לנהל כל שינוי דרך מיגרציות.

המערכת זורעת נתוני התחלה עריכים רק אם טבלת החתונות ריקה.

## פריסה ב־Vercel

1. חברו ב־Vercel את המאגר `https://github.com/yitzhakyosef/WeedingOS.git`.
2. Framework Preset: Next.js; Root Directory: ברירת המחדל.
3. הוסיפו ב־Project Settings → Environment Variables את חמשת המשתנים שב־`.env.example` לכל סביבה רצויה.
4. בצעו Deploy. `vercel.json` מגדיר את אזור פונקציות השרת ל־Frankfurt (`fra1`).
5. אל תסירו את סיסמת הגישה לפני הוספת Supabase Auth והרשאות משתמשים מלאות.

אין צורך לשלוח את מפתח Supabase לאף אחד: אפשר להדביק אותו ישירות במסך משתני הסביבה של Vercel. לאחר חיבור GitHub, כל push ל־`main` יוכל להפעיל פריסה אוטומטית.

## פורמט תאריכים

המשתמש מזין ורואה תמיד `DD/MM/YYYY`, וגם קובצי הייצוא משתמשים בפורמט זה. במסד PostgreSQL התאריך נשמר בטיפוס `DATE` קנוני (ללא "פורמט תצוגה"), ולכן הוא נשאר תקין למיון, סינון וחישובים; שכבת האפליקציה ממירה אותו בעת קלט ופלט.

## ייבוא Excel

במסך "אורחים" לחצו "הורדת תבנית" ולאחר מילוי הקובץ לחצו "ייבוא Excel". הכותרות המומלצות הן:

| שם פרטי | שם משפחה | שיוך למשפחה | קבוצה | צד |
| --- | --- | --- | --- | --- |
| חובה | רשות | למשל "משפחת כהן" | למשל "עבודה" | חתן / כלה / משותף |

אפשר להשתמש גם בעמודה `שם מלא`. כותרות מקבילות בעברית ובאנגלית נתמכות. מספר טלפון אינו חובה ויישאר ריק.

## בדיקות

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
npm audit
```

כספים נשמרים תמיד כמספר שלם של אגורות. כל רשומה משויכת ל־`wedding_id`; מחיקות דורשות אישור בממשק.
