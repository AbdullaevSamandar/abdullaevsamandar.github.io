// ============================================
// admin.js: admin panel (postlar va foydalanuvchilar)
// ============================================

const gate = document.querySelector(".admin-gate");
const area = document.querySelector(".admin-area");
const adminMsg = document.querySelector(".admin-message");

function say(text, type) {
  adminMsg.textContent = text;
  adminMsg.className = "auth-message admin-message " + (type || "");
}

// Sanani o'qishga qulay ko'rinishga keltiradi: 06.12.2026
function formatDate(iso) {
  return new Date(iso).toLocaleDateString("ru-RU");
}

// Kichik yordamchi: element yasaydi. Matn doim textContent orqali qo'yiladi,
// shunda kimdir postga <script> yozsa ham u kod bo'lib ishlamaydi (XSS himoyasi)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}


// ---------- 1. Ruxsatni tekshirish ----------
sessionReady.then(() => {
  if (!db) {
    gate.textContent = "Supabase ulanmagan.";
  } else if (!currentUser) {
    gate.replaceChildren("Avval ", makeLoginLink("kiring"), ".");
  } else if (currentProfile?.role !== "admin") {
    gate.textContent = "Bu sahifa faqat admin uchun.";
  } else {
    gate.hidden = true;
    area.hidden = false;
    loadPosts();
    loadUsers();
    loadAdminFiles();
    loadMessages();
  }
});


// ---------- 2. Yorliqlar ----------
document.querySelectorAll(".admin-tabs .auth-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tabs .auth-tab").forEach((t) => t.classList.toggle("active", t === tab));
    // Har bir bo'limni faqat o'z yorlig'i tanlanganda ko'rsatamiz
    ["posts", "users", "files", "messages"].forEach((name) => {
      document.getElementById("panel-" + name).hidden = tab.dataset.tab !== name;
    });
    say("");
  });
});


// ---------- 3. POSTLAR ----------
const postForm = document.getElementById("post-form");
const postList = document.getElementById("post-list");
const cancelBtn = document.getElementById("post-cancel");
// elements: formadagi maydonlar ro'yxati, nomi bo'yicha olinadi (masalan, fields.title)
const fields = postForm.elements;
let posts = [];

async function loadPosts() {
  // select: o'qish. order: eng yangisi tepada
  const { data, error } = await db
    .from("posts")
    .select("id, title, body, published, created_at")
    .order("created_at", { ascending: false });

  if (error) return say("Postlarni yuklab bo'lmadi. Qayta urinib ko\'ring.", "error");
  posts = data;
  renderPosts();
}

function renderPosts() {
  postList.replaceChildren();   // eski ro'yxatni tozalaymiz
  if (posts.length === 0) {
    postList.append(el("p", "page-lead", "Hali post yo'q. Yuqorida birinchisini yozing."));
    return;
  }
  posts.forEach((post) => {
    const row = el("div", "admin-row");
    const info = el("div", "admin-row-info");
    info.append(
      el("strong", "", post.title),
      el("span", "card-meta", formatDate(post.created_at) + " · " + (post.published ? "E'lon qilingan" : "Qoralama"))
    );

    const editBtn = el("button", "btn-small", "Tahrirlash");
    editBtn.type = "button";
    editBtn.addEventListener("click", () => startEdit(post));

    const delBtn = el("button", "btn-small danger", "O'chirish");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => deletePost(post));

    const actions = el("div", "admin-row-actions");
    actions.append(editBtn, delBtn);
    row.append(info, actions);
    postList.append(row);
  });
}

function startEdit(post) {
  fields.post_id.value = post.id;
  fields.title.value = post.title;
  fields.body.value = post.body;
  fields.published.checked = post.published;
  cancelBtn.hidden = false;
  postForm.scrollIntoView({ behavior: "smooth" });
}

function resetForm() {
  postForm.reset();
  fields.post_id.value = "";
  cancelBtn.hidden = true;
}

cancelBtn.addEventListener("click", resetForm);

postForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const post = {
    title: fields.title.value.trim(),
    body: fields.body.value.trim(),
    published: fields.published.checked,
    updated_at: new Date().toISOString()
  };

  // id bor bo'lsa: eski postni yangilaymiz. Yo'q bo'lsa: yangisini qo'shamiz
  const id = fields.post_id.value;
  const { error } = id
    ? await db.from("posts").update(post).eq("id", id)
    : await db.from("posts").insert(post);

  if (error) return say("Saqlanmadi. Qayta urinib ko\'ring.", "error");
  say(id ? "Post yangilandi." : "Post qo'shildi.", "ok");
  resetForm();
  loadPosts();
});

async function deletePost(post) {
  // confirm: "Rostdan ham?" deb so'raydigan oyna
  if (!confirm('"' + post.title + '" o\'chirilsinmi? Qaytarib bo\'lmaydi.')) return;
  const { error } = await db.from("posts").delete().eq("id", post.id);
  if (error) return say("O'chirilmadi. Qayta urinib ko\'ring.", "error");
  say("Post o'chirildi.", "ok");
  loadPosts();
}


// ---------- 4. FOYDALANUVCHILAR ----------
const userList = document.getElementById("user-list");

async function loadUsers() {
  // rpc: bazadagi funksiyani chaqirish (admin_list_users)
  const { data, error } = await db.rpc("admin_list_users");
  if (error) return say("Foydalanuvchilarni yuklab bo'lmadi. Qayta urinib ko\'ring.", "error");

  userList.replaceChildren();
  data.forEach((user) => {
    const tr = el("tr");
    const isMe = user.id === currentUser.id;

    // Rol tanlash (o'zimizniki o'zgarmaydi)
    const roleSelect = el("select", "admin-select");
    ["user", "admin"].forEach((r) => {
      const opt = el("option", "", r);
      opt.value = r;
      opt.selected = user.role === r;
      roleSelect.append(opt);
    });
    roleSelect.disabled = isMe;
    roleSelect.addEventListener("change", () => changeRole(user, roleSelect));

    const delBtn = el("button", "btn-small danger", "O'chirish");
    delBtn.type = "button";
    delBtn.disabled = isMe;
    delBtn.addEventListener("click", () => deleteUser(user));

    const roleTd = el("td");
    roleTd.append(roleSelect);
    const actTd = el("td");
    actTd.append(delBtn);

    tr.append(
      el("td", "", (user.username || "—") + (isMe ? " (siz)" : "")),
      el("td", "", user.email),
      roleTd,
      el("td", "", formatDate(user.created_at)),
      actTd
    );
    userList.append(tr);
  });
}

async function changeRole(user, select) {
  const { error } = await db.rpc("set_user_role", { target: user.id, new_role: select.value });
  if (error) {
    say("Rol o'zgarmadi. Qayta urinib ko\'ring.", "error");
    select.value = user.role;   // eski holatiga qaytaramiz
  } else {
    user.role = select.value;
    say((user.username || user.email) + " endi: " + select.value, "ok");
  }
}

async function deleteUser(user) {
  if (!confirm((user.username || user.email) + " butunlay o'chirilsinmi? Qaytarib bo'lmaydi.")) return;
  const { error } = await db.rpc("admin_delete_user", { target: user.id });
  if (error) return say("O'chirilmadi. Qayta urinib ko\'ring.", "error");
  say("Foydalanuvchi o'chirildi.", "ok");
  loadUsers();
}


// ---------- 5. FAYLLAR ----------
const fileForm = document.getElementById("file-form");
const adminFileList = document.getElementById("admin-file-list");

async function loadAdminFiles() {
  const { data, error } = await db
    .from("files")
    .select("id, title, path, size_bytes, created_at")
    .order("created_at", { ascending: false });
  if (error) return say("Fayllarni yuklab bo'lmadi. Qayta urinib ko\'ring.", "error");

  adminFileList.replaceChildren();
  if (data.length === 0) {
    adminFileList.append(el("p", "page-lead", "Hali fayl yo'q."));
    return;
  }
  data.forEach((file) => {
    const row = el("div", "admin-row");
    const info = el("div", "admin-row-info");
    const kb = file.size_bytes ? Math.round(file.size_bytes / 1024) + " KB · " : "";
    info.append(el("strong", "", file.title), el("span", "card-meta", kb + formatDate(file.created_at)));

    const delBtn = el("button", "btn-small danger", "O'chirish");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => deleteFile(file));
    const actions = el("div", "admin-row-actions");
    actions.append(delBtn);

    row.append(info, actions);
    adminFileList.append(row);
  });
}

fileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const f = fileForm.elements;
  const file = f.file.files[0];
  if (!file) return;

  // Xavfsizlik: faqat ruxsat berilgan turdagi fayllar (ro'yxat, "oq ro'yxat").
  // .html, .svg, .js kabi fayllar ichida zararli kod bo'lishi mumkin, ularni olmaymiz.
  // Asosiy tekshiruv Supabase'da ham bor (04-security.sql)
  // Skriptlar (.py, .sh va h.k.) faqat ODDIY MATN sifatida saqlanadi: brauzer ularni
  // ishga tushirmaydi, faqat yuklab oladi
  const scriptExts = ["py", "sh", "c", "rb", "ps1", "md"];
  const allowed = ["pdf", "zip", "txt", "png", "jpg", "jpeg", "webp", "docx", "xlsx", "pptx", "mp3", "mp4", ...scriptExts];
  const ext = file.name.split(".").pop().toLowerCase();
  if (!allowed.includes(ext)) return say("Bu turdagi faylni yuklab bo'lmaydi. Ruxsat: " + allowed.join(", "), "error");
  if (file.size > 50 * 1024 * 1024) return say("Fayl 50 MB dan katta bo'lmasin.", "error");

  // Fayl nomidagi bo'sh joy va g'alati belgilarni almashtiramiz, oldiga vaqt qo'shamiz:
  // "Mening fayl.pdf" -> "1765000000000-Mening_fayl.pdf" (nomlar to'qnashmasin)
  const safeName = Date.now() + "-" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const button = fileForm.querySelector("button[type=submit]");
  button.disabled = true;
  say("Yuklanyapti...");

  // 1) Faylning o'zini Storage'ga yuklaymiz
  // Skriptni "text/plain" turidagi yangi faylga o'raymiz (brauzer .py ga turli tur beradi)
  const body = scriptExts.includes(ext) ? new File([file], safeName, { type: "text/plain" }) : file;
  const { error: upErr } = await db.storage.from("files").upload(safeName, body, scriptExts.includes(ext) ? { contentType: "text/plain" } : {});
  if (upErr) {
    button.disabled = false;
    return say("Fayl yuklanmadi. Qayta urinib ko\'ring.", "error");
  }

  // 2) Fayl haqidagi ma'lumotni jadvalga yozamiz
  const { error } = await db.from("files").insert({
    title: f.title.value.trim(),
    description: f.description.value.trim() || null,
    path: safeName,
    size_bytes: file.size
  });
  button.disabled = false;
  if (error) {
    await db.storage.from("files").remove([safeName]);   // yarim qolgan faylni tozalaymiz
    return say("Saqlanmadi. Qayta urinib ko\'ring.", "error");
  }
  fileForm.reset();
  say("Fayl yuklandi.", "ok");
  loadAdminFiles();
});

async function deleteFile(file) {
  if (!confirm('"' + file.title + '" o\'chirilsinmi? Qaytarib bo\'lmaydi.')) return;
  const { error: stErr } = await db.storage.from("files").remove([file.path]);
  if (stErr) return say("Fayl o'chirilmadi. Qayta urinib ko\'ring.", "error");
  const { error } = await db.from("files").delete().eq("id", file.id);
  if (error) return say("Ma'lumot o'chirilmadi. Qayta urinib ko\'ring.", "error");
  say("Fayl o'chirildi.", "ok");
  loadAdminFiles();
}


// ---------- 6. KONTAKT XABARLARI ----------
const messageList = document.getElementById("message-list");
const messagesTab = document.querySelector('.admin-tabs [data-tab="messages"]');

async function loadMessages() {
  const { data, error } = await db
    .from("messages")
    .select("id, name, email, body, is_read, created_at")
    .order("created_at", { ascending: false });
  if (error) return say("Xabarlarni yuklab bo'lmadi. Qayta urinib ko\'ring.", "error");

  // Yorliqda o'qilmagan xabarlar sonini ko'rsatamiz: "Xabarlar (2)"
  const unread = data.filter((m) => !m.is_read).length;
  messagesTab.textContent = unread ? "Xabarlar (" + unread + ")" : "Xabarlar";

  messageList.replaceChildren();
  if (data.length === 0) {
    messageList.append(el("p", "page-lead", "Hali xabar yo'q."));
    return;
  }
  data.forEach((m) => {
    const box = el("div", "admin-row message-row" + (m.is_read ? "" : " unread"));
    const info = el("div", "admin-row-info");
    info.append(
      el("strong", "", m.name + (m.is_read ? "" : "  • yangi")),
      el("span", "card-meta", m.email + " · " + formatDate(m.created_at)),
      el("p", "message-body", m.body)
    );

    const actions = el("div", "admin-row-actions");
    if (!m.is_read) {
      const readBtn = el("button", "btn-small", "O'qildi");
      readBtn.type = "button";
      readBtn.addEventListener("click", async () => {
        await db.from("messages").update({ is_read: true }).eq("id", m.id);
        loadMessages();
      });
      actions.append(readBtn);
    }
    const delBtn = el("button", "btn-small danger", "O'chirish");
    delBtn.type = "button";
    delBtn.addEventListener("click", async () => {
      if (!confirm("Xabar o'chirilsinmi?")) return;
      const { error: e } = await db.from("messages").delete().eq("id", m.id);
      if (e) return say("O'chirilmadi. Qayta urinib ko\'ring.", "error");
      loadMessages();
    });
    actions.append(delBtn);

    box.append(info, actions);
    messageList.append(box);
  });
}
