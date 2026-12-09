// ============================================
// main.js: saytni "jonlantiradigan" kod
// Hamma sahifalar shu bitta faylni ishlatadi
// ============================================

// Xavfsizlik: "clickjacking"dan himoya. Yomon sayt bizning saytni ko'rinmas
// ramka (iframe) ichiga qo'yib, foydalanuvchini aldab tugma bostirishi mumkin.
// Agar sahifa boshqa sayt ichida ochilgan bo'lsa, uni yashiramiz va o'zimizga o'tamiz
if (window.top !== window.self) {
  document.documentElement.style.display = "none";
  try { window.top.location = window.location.href; } catch (e) { /* ruxsat berilmasa, yashirin qoladi */ }
}

// Foydalanuvchi kompyuterida "harakatni kamaytirish" yoqilganmi?
// Yoqilgan bo'lsa, animatsiyalarni o'chiramiz (ba'zi odamlarga harakat noqulay)
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


// ============================================
// 1. TELEFON MENYUSI (gamburger tugma)
// ============================================
const menuBtn = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");

if (menuBtn && nav) {
  menuBtn.addEventListener("click", () => {
    // toggle: "open" klassi bo'lsa olib tashlaydi, bo'lmasa qo'shadi
    const isOpen = nav.classList.toggle("open");
    menuBtn.classList.toggle("open", isOpen);
    // aria-expanded: ekran o'quvchi dasturlarga menyu ochiq-yopiqligini aytadi
    menuBtn.setAttribute("aria-expanded", isOpen);
  });
}


// ============================================
// 2. UZ / EN TIL ALMASHTIRISH
// ============================================

// Inglizcha matnlar lug'ati. Kalit (chapda) HTML'dagi data-i18n bilan bir xil
// O'zbekcha matnlar lug'atda yo'q: ular HTML'ning o'zidan olinadi
const english = {
  "notice.building": "This site is under construction: some sections are not finished yet.",
  "nav.home": "Home",
  "nav.about": "About",
  "nav.projects": "Projects",
  "nav.blog": "Blog",
  "nav.contact": "Contact us",
  "nav.login": "Log in",
  "nav.logout": "Log out",
  "nav.files": "CTF scripts",
  "files.title": "CTF scripts",
  "files.lead": "My scripts for CTF challenges. Sign in to download them.",
  "files.warn": "Use these scripts only on systems you own or are allowed to test (CTF platforms, your own lab). Attacking other people's systems is illegal.",
  "footer.rights": "All rights reserved.",

  "hero.title": "Hi, I'm Samandar",
  "hero.subtitle": "Cybersecurity & web development",
  "hero.intro": "I'm a student. I'm learning Python and building websites from scratch. I'm also into Linux and cybersecurity.",
  "hero.projects": "My projects",
  "hero.contact": "Get in touch",
  "home.projects": "// Latest projects",
  "home.blog": "// From the blog",
  "home.all": "See all →",

  "about.title": "About me",
  "about.lead": "Hi! I'm Samandar, a student. I'm learning cybersecurity and web development.",
  "projects.title": "Projects",
  "projects.lead": "Things I've built and what I'm working on now.",
  "blog.title": "Blog",
  "blog.lead": "Short notes about what I'm learning.",
  "contact.title": "Contact us",
  "contact.lead": "Have a question or an idea? Write to me, I'll reply soon."
};

const langBtn = document.querySelector(".lang-btn");
const textElements = document.querySelectorAll("[data-i18n]");

// Har bir elementning asl o'zbekcha matnini eslab qolamiz
textElements.forEach((el) => {
  el.dataset.uz = el.textContent.trim();
});

// localStorage: brauzer xotirasi. Boshqa sahifaga o'tsangiz ham til saqlanadi.
// Ba'zi brauzerlarda (masalan, maxfiy rejimda) xotira yopiq bo'ladi va xato beradi.
// try/catch shu xatoni "ushlab" oladi, sayt buzilmasdan ishlashda davom etadi
let currentLang = "uz";

function loadLang() {
  try { return localStorage.getItem("lang") || "uz"; } catch (e) { return "uz"; }
}

function saveLang(lang) {
  try { localStorage.setItem("lang", lang); } catch (e) { /* xotira yopiq: e'tibor bermaymiz */ }
}

function setLanguage(lang) {
  currentLang = lang;
  textElements.forEach((el) => {
    const key = el.dataset.i18n;
    // Inglizcha tanlangan va lug'atda bor bo'lsa, inglizchasini qo'yamiz
    el.textContent = (lang === "en" && english[key]) ? english[key] : el.dataset.uz;
  });

  document.documentElement.lang = lang;   // <html lang="..."> ni ham yangilaymiz

  // Tugmada tanlangan til yashil bo'ladi
  document.querySelectorAll("[data-lang]").forEach((span) => {
    span.classList.toggle("active", span.dataset.lang === lang);
  });

  saveLang(lang);
}

if (langBtn) {
  langBtn.addEventListener("click", () => {
    setLanguage(currentLang === "uz" ? "en" : "uz");
  });
}

// Sahifa ochilganda oxirgi tanlangan tilni qo'yamiz (birinchi marta: o'zbekcha)
setLanguage(loadLang());


// ============================================
// 3. TERMINAL "YOZILISH" EFFEKTI ($ whoami)
// ============================================
const terminal = document.querySelector(".terminal-line");

if (terminal) {
  const fullText = terminal.textContent;  // "$ whoami"

  // Miltillovchi kursor (CSS'da animatsiya qilinadi)
  const cursor = document.createElement("span");
  cursor.className = "cursor";

  if (reduceMotion) {
    // Animatsiyasiz: matn darhol chiqadi
    terminal.append(cursor);
  } else {
    terminal.textContent = "";
    const typed = document.createTextNode("");
    terminal.append(typed, cursor);

    let i = 0;
    // setInterval: har 120 millisekundda bitta harf qo'shadi
    const timer = setInterval(() => {
      typed.textContent += fullText[i];
      i++;
      if (i >= fullText.length) clearInterval(timer);  // tugadi, to'xtatamiz
    }, 120);
  }
}


// ============================================
// 4. PASTGA TUSHGANDA SILLIQ PAYDO BO'LISH
// ============================================
if (!reduceMotion && "IntersectionObserver" in window) {
  // Qaysi elementlar animatsiya bilan chiqadi
  const items = document.querySelectorAll(
    ".hero-text > *, .hero-image, .page > *, .card"
  );

  items.forEach((el) => {
    el.classList.add("reveal");   // boshida ko'rinmas (CSS'da opacity: 0)
  });

  // Kartalar ketma-ket chiqsin: har biri oldingisidan biroz kechroq
  document.querySelectorAll(".card-grid").forEach((grid) => {
    grid.querySelectorAll(".card").forEach((card, index) => {
      card.style.transitionDelay = (index * 0.1) + "s";
    });
  });

  // IntersectionObserver: element ekranga kirganini "kuzatib turadi"
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");  // ko'rinadigan qilamiz
        observer.unobserve(entry.target);       // bir marta yetarli
        // Animatsiya tugagach kechikishni olib tashlaymiz, aks holda hover ham kechikadi
        setTimeout(() => { entry.target.style.transitionDelay = ""; }, 1200);
      }
    });
  }, { threshold: 0.1 });  // elementning 10% ko'rinsa ishlaydi

  items.forEach((el) => observer.observe(el));
}


// ============================================
// 5. KONTAKT FORMASI
// Xabar Supabase bazasiga yoziladi, admin panelning 'Xabarlar' bo'limida o'qiladi
// ============================================
const contactForm = document.querySelector(".contact-form");

if (contactForm) {
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();   // brauzerning odatiy "yuborish"ini to'xtatadi

    let note = contactForm.querySelector(".form-note");
    if (!note) {
      note = document.createElement("p");
      note.className = "form-note";
      contactForm.append(note);
    }

    const f = contactForm.elements;

    // "Asal tuzog'i" (honeypot): odam bu yashirin maydonni ko'rmaydi va to'ldirmaydi.
    // Spam-robot esa hamma maydonni to'ldiradi. To'ldirilgan bo'lsa, jimgina to'xtaymiz
    if (f.website.value) return;

    // db: session.js'dagi Supabase ulanishi
    if (typeof db === "undefined" || !db) {
      note.textContent = "Forma hozir ishlamayapti. GitHub orqali bog'laning.";
      return;
    }

    const button = contactForm.querySelector("button");
    button.disabled = true;           // ikki marta bosilmasin
    note.textContent = "Yuborilyapti...";

    // Xabar Supabase'dagi messages jadvaliga yoziladi, uni faqat admin o'qiydi
    const { error } = await db.from("messages").insert({
      name: f.name.value.trim(),
      email: f.email.value.trim(),
      body: f.message.value.trim()
    });

    button.disabled = false;
    if (error) {
      note.textContent = "Xabar yuborilmadi. Birozdan keyin qayta urinib ko'ring.";
    } else {
      note.textContent = "Rahmat! Xabaringiz yetib keldi, tez orada javob beraman.";
      contactForm.reset();
    }
  });
}
