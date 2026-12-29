/* A trial page: does a pupil's school Google account agree to sign in to a site of ours?
   Google hands the answer to this browser only, after the #. Nothing is sent or saved, and the pupil's details are never shown. */
const CLIENT = ""; // the OAuth client ID from Google Cloud. It is public by design. There is no secret here
const HOME = location.origin + location.pathname.replace(/index\.html$/, "");
const SCHOOL = "edu-darom.org.il"; // the Ministry's Google cloud, south district
const MINISTRY = "https://www.google.com/a/" + SCHOOL + "/ServiceLogin?continue=https://www.google.com/";
const KEY = "login-test";
const app = document.getElementById("app");

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const out = (text, href, cls) => { const a = el("a", cls, text); a.href = href; a.target = "_blank"; a.rel = "noopener"; return a; };
const rand = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
const list = (cls, rows) => el("ul", cls, ...rows.map(r => el("li", "", r)));

const ask = who => {
  const state = who + "." + rand(), nonce = rand();
  localStorage.setItem(KEY, JSON.stringify({state, nonce}));
  const q = new URLSearchParams({client_id: CLIENT, redirect_uri: HOME, response_type: "id_token", scope: "openid email profile", state, nonce, prompt: "select_account"});
  if (who === "pupil") q.set("hd", SCHOOL);
  window.open("https://accounts.google.com/o/oauth2/v2/auth?" + q, "_blank", "noopener");
};
const button = (text, cls, who) => { const b = el("button", CLIENT ? cls : cls + " off", text); b.type = "button"; b.disabled = !CLIENT; b.onclick = () => ask(who); return b; };

const start = () => {
  app.append(
    el("h1", "", "דף ניסיון: כניסה עם Google"),
    el("p", "", "בודקים אם חשבון של תלמיד יכול להיכנס לאתר שלנו. הסיסמה נכתבת רק באתר של משרד החינוך."),
    el("ol", "",
      el("li", "", el("p", "n", "1. התלמיד נכנס לחשבון שלו"), out("נכנסים עם משרד החינוך", MINISTRY, "b"), el("p", "small", "נפתח Google? סוגרים את הלשונית וחוזרים לכאן.")),
      el("li", "", el("p", "n", "2. בודקים"), button("כניסה עם Google", "b two", "pupil"), el("p", "small", CLIENT ? "בוחרים בחשבון של התלמיד." : "הכפתור יעבוד אחרי שהדף יחובר ל-Google."))),
    el("div", "look", el("h2", "", "מה ראיתם אחרי שלב 2?"), list("", [
      "דף ירוק, \"זה עובד\": החשבון מאשר כניסה לאתר שלנו.",
      "מסך של Google שהגישה חסומה, או שמנהל צריך לאשר: החשבון חסום. מצלמים, ולא לוחצים על בקשת גישה.",
      "משהו אחר: מצלמים את המסך, בלי פרטים של התלמיד."])),
    button("בדיקה של המורה, עם חשבון Google רגיל", "a", "teacher"));
};

const back = (...kids) => { const a = el("a", "a", "חזרה לדף הניסיון"); a.href = HOME; app.append(...kids, a); };
const fail = (title, text) => back(el("div", "res bad", el("h1", "", title)), el("p", "", text));

const read = (jwt, want) => {
  const c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")), x => x.charCodeAt(0))));
  if (c.nonce !== want.nonce || c.aud !== CLIENT) throw new Error("not ours");
  return c;
};

const answer = p => {
  history.replaceState(null, "", HOME); // the answer leaves the address bar at once
  let want = null; try { want = JSON.parse(localStorage.getItem(KEY)); } catch {} localStorage.removeItem(KEY);
  if (!want || p.get("state") !== want.state) return fail("צריך להתחיל מחדש", "התשובה לא שייכת לניסיון הזה. חוזרים ומנסים שוב.");
  if (p.has("error")) return p.get("error") === "access_denied"
    ? fail("הכניסה לא אושרה", "Google החזיר סירוב. אם לחצתם ביטול, מנסים שוב. אם לא, מצלמים את המסך הזה.")
    : fail("הכניסה לא הצליחה", "מצלמים את המסך הזה. קוד התקלה: " + p.get("error").slice(0, 60));
  let c; try { c = read(p.get("id_token"), want); } catch { return fail("התשובה לא נקראה", "חוזרים ומנסים שוב."); }
  const name = (c.name || "").trim(), school = c.hd || "", pupil = want.state.startsWith("pupil.");
  const right = !pupil || school === SCHOOL;
  back(
    el("div", "res " + (right ? "ok" : "bad"), el("h1", "", right ? "זה עובד" : "זה לא חשבון של תלמיד")),
    el("p", "", right ? (pupil ? "חשבון בית הספר אישר כניסה לאתר שלנו." : "הדף מחובר ל-Google. עכשיו מנסים עם תלמיד.") : "נכנסתם עם חשבון אחר. חוזרים, ובוחרים בחשבון של בית הספר."),
    el("h2", "", "מה Google מסר לנו"),
    list("got", [
      name ? "שם: כן, " + name.split(/\s+/).length + " מילים, " + (/[א-ת]/.test(name) ? "בעברית" : "לא בעברית") : "שם: לא",
      c.email ? "מייל: כן" : "מייל: לא",
      school ? "ארגון: " + school : "ארגון: אין, חשבון פרטי",
      c.sub ? "מספר קבוע לחשבון: כן" : "מספר קבוע לחשבון: לא"]),
    el("p", "small", "הפרטים עצמם לא מוצגים ולא נשמרים, אז אפשר לצלם את המסך. בסוף יוצאים מהחשבון במחשב."));
  app.append(el("br"), out("יציאה מחשבון Google", "https://accounts.google.com/Logout", "a"));
};

const p = new URLSearchParams(location.hash.slice(1));
p.has("id_token") || p.has("error") ? answer(p) : start();
