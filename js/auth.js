// ============================================
// auth.js: kirish va ro'yxatdan o'tish
// ============================================

const messageBox = document.querySelector(".auth-message");

// Xabar chiqaruvchi yordamchi funksiya. type: "error" (qizil) yoki "ok" (yashil)
function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "auth-message " + (type || "");
}

// Supabase bilan bog'lanish session.js faylida qilinadi (db o'zgaruvchisi).
// Sozlama bo'sh bo'lsa, ogohlantiramiz
if (!db) {
  showMessage("Supabase hali ulanmagan: js/config.js faylini to'ldiring.", "error");
}


// ---------- 1. Yorliqlarni almashtirish (Kirish / Ro'yxatdan o'tish) ----------
const tabs = document.querySelectorAll(".auth-tab");
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.toggle("active", t === tab));
    const isLogin = tab.dataset.tab === "login";
    loginForm.hidden = !isLogin;       // hidden: elementni yashiradi
    registerForm.hidden = isLogin;
    showMessage("");
  });
});


// ---------- 2. Ro'yxatdan o'tish ----------
registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) return;

  // FormData: formadagi hamma maydonlarni bir yo'la oladi
  const data = new FormData(registerForm);
  showMessage("Yuborilyapti...");

  // async/await: internetdan javob kelguncha "kutib turadi"
  const { error } = await db.auth.signUp({
    email: data.get("email"),
    password: data.get("password"),
    options: {
      data: { username: data.get("username") },  // username'ni ham saqlaymiz
      emailRedirectTo: location.origin + location.pathname.replace("login.html", "") + "login.html"
    }
  });

  if (error) {
    // Bazada xato: ko'pincha bu username allaqachon band degani
    const text = error.message.includes("Database error")
      ? "Bu username band. Boshqasini tanlang."
      : "Ro'yxatdan o'tib bo'lmadi. Ma'lumotlarni tekshirib, birozdan keyin qayta urinib ko'ring.";
    showMessage(text, "error");
  } else {
    showMessage("Tayyor! Emailingizga tasdiqlash xati yuborildi. Xatdagi havolani bosing.", "ok");
    registerForm.reset();   // formani tozalaydi
  }
});


// ---------- 3. Kirish ----------
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) return;

  const data = new FormData(loginForm);
  showMessage("Tekshirilyapti...");

  const { error } = await db.auth.signInWithPassword({
    email: data.get("email"),
    password: data.get("password")
  });

  if (error) {
    // Aniq sababni aytmaymiz ("email yo'q" yoki "parol xato"): bu xakerlarga yordam bermasligi uchun
    showMessage("Email yoki parol noto'g'ri, yoki email hali tasdiqlanmagan.", "error");
  } else {
    showMessage("Xush kelibsiz! Bosh sahifaga o'tyapmiz...", "ok");
    setTimeout(() => { location.href = "index.html"; }, 1200);
  }
});


// ---------- 4. GitHub orqali kirish ----------
document.querySelectorAll(".auth-oauth").forEach((btn) => {
  btn.addEventListener("click", async () => {
    if (!db) return;

    // Avval Supabase'dan so'raymiz: bu usul yoqilganmi? Yoqilmagan bo'lsa,
    // xunuk xato sahifasiga o'tib ketmasdan, shu yerda tushunarli xabar chiqaramiz
    try {
      const res = await fetch(SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: SUPABASE_ANON_KEY } });
      const settings = await res.json();
      if (!settings.external?.[btn.dataset.provider]) {
        showMessage("GitHub orqali kirish hali yoqilmagan. Hozircha email bilan kiring.", "error");
        return;
      }
    } catch (e) { /* tekshira olmasak ham davom etamiz */ }

    const { error } = await db.auth.signInWithOAuth({
      provider: btn.dataset.provider,   // "github"
      options: { redirectTo: location.href.replace("login.html", "index.html") }
    });
    if (error) showMessage("GitHub orqali kirib bo'lmadi. Qayta urinib ko'ring.", "error");
  });
});


// ---------- 5. Allaqachon kirgan bo'lsa ----------
if (db) {
  db.auth.getSession().then(({ data }) => {
    if (data.session) {
      const name = data.session.user.user_metadata.username || data.session.user.email;
      showMessage("Siz allaqachon kirgansiz: " + name, "ok");
    }
  });
}
