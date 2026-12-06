// ============================================
// session.js: hamma sahifalarda "kim kirgan?" ni tekshiradi
// Kirgan bo'lsa menyudagi "Kirish" -> "Chiqish" bo'ladi,
// admin bo'lsa menyuga "Admin" havolasi qo'shiladi
// ============================================

// Supabase bilan bog'lanish (config.js to'ldirilgan bo'lsa)
let db = null;
if (typeof SUPABASE_URL !== "undefined" && SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase) {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// Hozir kirgan foydalanuvchi va uning profili (boshqa fayllar ham ishlatadi)
let currentUser = null;
let currentProfile = null;

// Promise: "keyinroq tayyor bo'ladigan natija". admin.js va boshqalar shuni kutadi
const sessionReady = (async () => {
  if (!db) return;

  const { data } = await db.auth.getSession();
  if (!data.session) return;            // kirmagan

  currentUser = data.session.user;

  // O'z profilimizni o'qiymiz (RLS faqat o'zimiznikini beradi)
  const { data: profile } = await db
    .from("profiles")
    .select("username, role")
    .eq("id", currentUser.id)
    .single();
  currentProfile = profile;

  updateNav();
})();

function updateNav() {
  const loginLink = document.querySelector(".nav-login");
  if (!loginLink) return;

  // "Kirish" -> "Chiqish"
  loginLink.dataset.i18n = "nav.logout";
  loginLink.dataset.uz = "Chiqish";
  loginLink.textContent = (document.documentElement.lang === "en") ? "Log out" : "Chiqish";
  loginLink.title = currentProfile?.username || currentUser.email;   // sichqoncha ustiga kelganda
  loginLink.href = "#";
  loginLink.addEventListener("click", async (event) => {
    event.preventDefault();
    await db.auth.signOut();             // tizimdan chiqish
    location.href = "index.html";
  });

  // Kirganlarga "Fayllar", admin'ga yana "Admin" havolasini qo'shamiz
  addNavLink(loginLink, "files.html", "Fayllar", "nav.files");
  if (currentProfile?.role === "admin") {
    addNavLink(loginLink, "admin.html", "Admin");
  }
}

function addNavLink(loginLink, href, text, i18nKey) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = href;
  a.textContent = text;
  if (i18nKey) {
    a.dataset.i18n = i18nKey;
    a.dataset.uz = text;
    if (document.documentElement.lang === "en" && english[i18nKey]) a.textContent = english[i18nKey];
  }
  if (location.pathname.endsWith(href)) a.className = "active";
  li.append(a);
  loginLink.parentElement.before(li);
}


// "Kiring" havolasini xavfsiz yasaydi (innerHTML ishlatmasdan).
// innerHTML matnni kod sifatida o'qiydi, shuning uchun undan qochamiz
function makeLoginLink(text) {
  const a = document.createElement("a");
  a.href = "login.html";
  a.textContent = text;
  return a;
}
