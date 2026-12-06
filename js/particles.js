// ============================================
// particles.js: bosh sahifadagi "zarrachalar" effekti
//
// G'oya: minglab kichik yashil nuqtalar birgalikda shakl yasaydi.
// Pastga aylantirganda (scroll) nuqtalar sochilib ketadi va keyingi
// shaklga yig'iladi:  S harfi -> terminal ">_" -> qulf -> globus
//
// Hech qanday tashqi kutubxona ishlatilmaydi: faqat brauzerning o'z
// <canvas> chizish vositasi. Shuning uchun yangi xavfsizlik xavfi yo'q.
// ============================================

(function () {
  const canvas = document.querySelector(".particles-canvas");
  if (!canvas || !document.querySelector(".hero-scroll")) return;

  // "Harakatni kamaytirish" yoqilgan bo'lsa, effektni umuman ishga tushirmaymiz:
  // oddiy "S" rasmi qoladi
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Telefonda nuqtalar kamroq: protsessor qiynalmasin, batareya tez tugamasin
  const isSmall = window.innerWidth < 768;
  const COUNT = isSmall ? 1400 : 2600;
  const COLOR = "34, 211, 166";            // --accent rangi (#22d3a6) RGB ko'rinishida


  // ---------- 1. SHAKLLAR ----------
  // Har bir shakl: COUNT ta nuqta, har biri {x, y, z} (-1 dan 1 gacha).
  // Tekis shakllarni yashirin kichik canvas'ga chizib, bo'yalgan
  // piksellardan tasodifiy nuqtalar tanlaymiz

  const SIZE = 220;   // yashirin canvas o'lchami

  // Eski brauzerlarda roundRect (yumaloq burchakli to'rtburchak) bo'lmasa, oddiy to'rtburchak chizamiz
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  }

  function pointsFromDrawing(draw) {
    const off = document.createElement("canvas");
    off.width = off.height = SIZE;
    const c = off.getContext("2d");
    c.fillStyle = c.strokeStyle = "#fff";
    draw(c);

    // Bo'yalgan (shaffof bo'lmagan) piksellarni yig'amiz
    const data = c.getImageData(0, 0, SIZE, SIZE).data;
    const filled = [];
    for (let y = 0; y < SIZE; y += 2) {
      for (let x = 0; x < SIZE; x += 2) {
        if (data[(y * SIZE + x) * 4 + 3] > 128) filled.push([x, y]);
      }
    }

    // Ulardan COUNT tasini tasodifiy tanlaymiz va -1..1 oralig'iga keltiramiz
    const pts = [];
    for (let i = 0; i < COUNT; i++) {
      const [x, y] = filled[Math.floor(Math.random() * filled.length)];
      pts.push({
        x: (x + Math.random() * 2) / SIZE * 2 - 1,
        y: (y + Math.random() * 2) / SIZE * 2 - 1,
        z: (Math.random() - 0.5) * 0.25          // ozgina qalinlik: 3D ko'rinsin
      });
    }
    return pts;
  }

  // "S" harfi (saytdagi shrift bilan)
  function shapeLetter() {
    return pointsFromDrawing((c) => {
      c.font = '700 190px "Space Grotesk", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("S", SIZE / 2, SIZE / 2 + 8);
    });
  }

  // Terminal oynasi va ">_" belgisi (Linux)
  function shapeTerminal() {
    return pointsFromDrawing((c) => {
      c.lineWidth = 8;
      c.beginPath();
      c.roundRect(14, 34, 192, 152, 16);         // oyna ramkasi
      c.moveTo(14, 64);
      c.lineTo(206, 64);                          // tepa chiziq
      c.stroke();
      c.font = '700 96px "JetBrains Mono", monospace';
      c.textBaseline = "middle";
      c.fillText(">_", 38, 128);
    });
  }

  // Qulf (kiberxavfsizlik): halqa, tana chizig'i va kalit teshigi
  function shapeLock() {
    return pointsFromDrawing((c) => {
      c.lineWidth = 12;
      c.beginPath();
      c.arc(SIZE / 2, 92, 44, Math.PI, 0);        // qulf halqasi
      c.moveTo(SIZE / 2 + 44, 92);
      c.lineTo(SIZE / 2 + 44, 112);
      c.moveTo(SIZE / 2 - 44, 92);
      c.lineTo(SIZE / 2 - 44, 112);
      c.stroke();
      c.beginPath();
      c.roundRect(40, 112, 140, 96, 16);          // qulf tanasi (faqat chizig'i)
      c.stroke();
      c.beginPath();
      c.arc(SIZE / 2, 150, 14, 0, Math.PI * 2);   // kalit teshigi
      c.fill();
      c.fillRect(SIZE / 2 - 6, 152, 12, 34);
    });
  }

  // Globus (veb): haqiqiy 3D shar sirtidagi nuqtalar
  function shapeGlobe() {
    const pts = [];
    const golden = Math.PI * (3 - Math.sqrt(5));  // nuqtalarni teng taqsimlash uchun
    for (let i = 0; i < COUNT; i++) {
      const y = 1 - (i / (COUNT - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * golden;
      pts.push({ x: Math.cos(a) * r * 0.85, y: y * 0.85, z: Math.sin(a) * r * 0.85 });
    }
    return pts;
  }


  // ---------- 2. NUQTALAR ----------
  let shapes = [];
  // Har bir nuqta uchun "sochilish yo'nalishi": shakllar orasida shu tomonga uchib ketadi
  const scatter = [];
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * Math.PI * 2;
    const b = Math.acos(Math.random() * 2 - 1);
    const d = 0.6 + Math.random() * 1.2;
    scatter.push({
      x: Math.sin(b) * Math.cos(a) * d,
      y: Math.sin(b) * Math.sin(a) * d,
      z: Math.cos(b) * d,
      size: 0.6 + Math.random() * 1.1             // har xil kattalik: jonliroq ko'rinadi
    });
  }


  // ---------- 3. O'LCHAM VA JOYLASHUV ----------
  // Kanvas "hero" bo'limining ichida turadi. Shakl markazi: eski "S" doirasi joyi
  const hero = document.querySelector(".hero");
  const heroScroll = document.querySelector(".hero-scroll");
  const stageLabel = document.querySelector(".hero-stage");
  let width = 0, height = 0, dpr = 1, centerX = 0, centerY = 0, scale = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);   // juda o'tkir ekranlarda ham 2 dan oshirmaymiz
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const h = hero.getBoundingClientRect();
    const r = document.querySelector(".hero-image").getBoundingClientRect();
    centerX = r.left - h.left + r.width / 2;
    centerY = r.top - h.top + r.height / 2;
    scale = r.width * (width < 769 ? 0.5 : 0.6);   // telefonda biroz kichikroq
  }


  // ---------- 4. SCROLL VA SICHQONCHA ----------
  // hero-scroll baland quti, hero esa uning ichida "yopishib" (sticky) turadi.
  // Shu quti bo'ylab qancha pastga tushganimiz = qaysi shakl ko'rinishi
  let progress = 0;        // hozir ko'rsatilayotgan holat (silliq o'zgaradi)
  let target = 0;          // scroll bo'yicha bo'lishi kerak bo'lgan holat
  let mouseX = 0, mouseY = 0;
  let spin = 0, lastTime = 0;   // globus aylanishi uchun

  // Har bir shakl uchun yozuv (o'zbekcha va inglizcha)
  const labels = {
    uz: ["01 / Salom", "02 / Linux", "03 / Kiberxavfsizlik", "04 / Veb-dasturlash"],
    en: ["01 / Hello", "02 / Linux", "03 / Cybersecurity", "04 / Web development"]
  };
  let shownStage = -1;

  function updateTarget() {
    const top = heroScroll.getBoundingClientRect().top;
    const range = heroScroll.offsetHeight - hero.offsetHeight;
    const ratio = range > 0 ? Math.min(Math.max(-top / range, 0), 1) : 0;

    // Har bir shakl bir oz "to'xtab" tursin: o'tish faqat ikki shakl orasining
    // o'rta qismida bo'ladi, chetlarida shakl joyida qoladi
    const raw = ratio * (shapes.length - 1);
    const k = Math.floor(raw);
    const f = Math.min(Math.max((raw - k - 0.25) / 0.5, 0), 1);
    target = Math.min(k + f, shapes.length - 1);
  }

  function updateLabel() {
    const stage = Math.round(progress);
    const lang = document.documentElement.lang === "en" ? "en" : "uz";
    const text = labels[lang][stage];
    if (stageLabel && stageLabel.textContent !== text) {
      stageLabel.textContent = text;     // textContent: xavfsiz usul
      shownStage = stage;
    }
  }

  window.addEventListener("scroll", updateTarget, { passive: true });
  window.addEventListener("resize", () => { resize(); updateTarget(); });
  window.addEventListener("pointermove", (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });


  // ---------- 5. CHIZISH ----------
  // Silliq o'tish: boshida va oxirida sekin, o'rtada tez
  const ease = (t) => t * t * (3 - 2 * t);

  function frame(time) {
    progress += (target - progress) * 0.07;     // keskin emas, asta-sekin yetib boradi
    updateLabel();

    const k = Math.min(Math.floor(progress), shapes.length - 2);
    const t = ease(Math.min(Math.max(progress - k, 0), 1));
    const from = shapes[k];
    const to = shapes[k + 1];
    const spread = Math.sin(t * Math.PI);       // o'rtada eng ko'p sochiladi, chetlarda 0

    // Shakl u yoqdan-bu yoqqa tebranadi va sichqonchaga qarab buriladi.
    // Globusga yaqinlashgan sari u to'liq aylana boshlaydi
    const dt = lastTime ? time - lastTime : 16;
    lastTime = time;
    spin += dt * 0.0004 * Math.min(Math.max(progress - 2, 0), 1);
    const angleY = Math.sin(time * 0.0005) * 0.45 + mouseX * 0.3 + spin;
    const angleX = mouseY * 0.2;
    const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
    const cosX = Math.cos(angleX), sinX = Math.sin(angleX);

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";   // ustma-ust tushgan nuqtalar yorqinroq: "nur" effekti

    for (let i = 0; i < COUNT; i++) {
      const a = from[i], b = to[i], s = scatter[i];

      // Ikki shakl orasidagi joy + sochilish
      const x = a.x + (b.x - a.x) * t + s.x * spread;
      const y = a.y + (b.y - a.y) * t + s.y * spread;
      const z = a.z + (b.z - a.z) * t + s.z * spread;

      // 3D aylantirish (Y o'qi, keyin X o'qi atrofida)
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y1 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      // Perspektiva: yaqin nuqtalar kattaroq va yorqinroq
      const depth = 1 / (1.8 - z2 * 0.6);
      const px = centerX + x1 * scale * depth * 1.8;
      const py = centerY + y1 * scale * depth * 1.8;
      const size = s.size * depth * 2;
      const alpha = Math.min(0.3 + depth * 0.9, 1) * (1 - spread * 0.3);

      ctx.fillStyle = `rgba(${COLOR}, ${alpha})`;
      ctx.fillRect(px, py, size, size);
    }

    requestAnimationFrame(frame);
  }


  // ---------- 6. ISHGA TUSHIRISH ----------
  // Shriftlar yuklanishini kutamiz, aks holda "S" boshqa shriftda chiqadi
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  fontsReady.then(() => {
    shapes = [shapeLetter(), shapeTerminal(), shapeLock(), shapeGlobe()];
    document.body.classList.add("has-particles");   // CSS hero'ni baland qiladi va "S" doirasini yashiradi
    resize();
    updateTarget();
    progress = target;
    requestAnimationFrame(frame);
  });
})();
