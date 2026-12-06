// ============================================
// post.js: bitta maqola va uning izohlari
// ============================================

// Manzildagi ?id=5 dan raqamni olamiz
const postId = Number(new URLSearchParams(location.search).get("id"));

const titleEl = document.getElementById("post-title");
const dateEl = document.getElementById("post-date");
const bodyEl = document.getElementById("post-body");
const commentsBox = document.getElementById("comments");
const commentForm = document.getElementById("comment-form");
const commentLogin = document.getElementById("comment-login");
const commentList = document.getElementById("comment-list");
const commentMsg = document.getElementById("comment-msg");

function sayComment(text, type) {
  commentMsg.textContent = text;
  commentMsg.className = "auth-message " + (type || "");
}

function fmt(iso) {
  return new Date(iso).toLocaleDateString("ru-RU");
}


// ---------- 1. Maqolani yuklash ----------
async function loadPost() {
  if (!db || !postId) {
    titleEl.textContent = "Maqola topilmadi";
    return;
  }

  // maybeSingle: bitta qator yoki hech narsa
  const { data: post } = await db
    .from("posts")
    .select("id, title, body, created_at")
    .eq("id", postId)
    .maybeSingle();

  if (!post) {
    titleEl.textContent = "Maqola topilmadi";
    return;
  }

  document.title = "Samandar | " + post.title;
  titleEl.textContent = post.title;
  dateEl.textContent = fmt(post.created_at);
  bodyEl.textContent = post.body;   // textContent: xavfsiz

  commentsBox.hidden = false;
  await sessionReady;               // kim kirganini bilib olamiz
  commentForm.hidden = !currentUser;
  commentLogin.hidden = !!currentUser;
  loadComments();
}


// ---------- 2. Izohlarni yuklash va chizish ----------
async function loadComments() {
  const { data, error } = await db
    .from("comments")
    .select("id, parent_id, user_id, author_name, is_author, body, created_at")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });

  if (error) return sayComment("Izohlarni yuklab bo'lmadi.", "error");

  commentList.replaceChildren();
  const top = data.filter((c) => !c.parent_id);           // asosiy izohlar
  if (top.length === 0) {
    commentList.append(Object.assign(document.createElement("p"), {
      className: "page-lead", textContent: "Hali izoh yo'q. Birinchi bo'lib yozing!"
    }));
  }

  top.forEach((comment) => {
    const block = renderComment(comment);
    // Shu izohga yozilgan javoblar (admin javoblari) ostida chiqadi
    data.filter((r) => r.parent_id === comment.id).forEach((reply) => {
      block.querySelector(".replies").append(renderComment(reply));
    });
    commentList.append(block);
  });
}

function renderComment(c) {
  const box = document.createElement("div");
  box.className = "comment" + (c.is_author ? " comment-author" : "");

  const head = document.createElement("p");
  head.className = "comment-head";
  const name = document.createElement("strong");
  name.textContent = c.author_name || "foydalanuvchi";
  head.append(name);
  if (c.is_author) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Muallif";
    head.append(badge);
  }
  const date = document.createElement("span");
  date.className = "card-meta";
  date.textContent = fmt(c.created_at);
  head.append(date);

  const text = document.createElement("p");
  text.className = "comment-body";
  text.textContent = c.body;

  const actions = document.createElement("div");
  actions.className = "comment-actions";

  const isAdmin = currentProfile?.role === "admin";

  // Admin asosiy izohga javob yoza oladi
  if (isAdmin && !c.parent_id) {
    const replyBtn = smallButton("Javob berish", () => showReplyForm(box, c));
    actions.append(replyBtn);
  }
  // O'z izohini yoki admin istalganini o'chiradi
  if (currentUser && (c.user_id === currentUser.id || isAdmin)) {
    actions.append(smallButton("O'chirish", () => deleteComment(c), "danger"));
  }

  const replies = document.createElement("div");
  replies.className = "replies";

  box.append(head, text, actions, replies);
  return box;
}

function smallButton(label, onClick, extra) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn-small " + (extra || "");
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}


// ---------- 3. Izoh yozish ----------
commentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = commentForm.elements.body.value.trim();
  if (!body) return;

  const { error } = await db.from("comments").insert({ post_id: postId, body });
  if (error) return sayComment("Yuborilmadi. Qayta urinib ko\'ring.", "error");

  commentForm.reset();
  sayComment("Izoh qo'shildi.", "ok");
  loadComments();
});


// ---------- 4. Admin javobi ----------
function showReplyForm(box, parent) {
  if (box.querySelector(".reply-form")) return;   // allaqachon ochiq

  const form = document.createElement("form");
  form.className = "comment-form reply-form";
  const area = document.createElement("textarea");
  area.rows = 2;
  area.required = true;
  area.maxLength = 2000;
  area.placeholder = "Muallif sifatida javob...";
  const send = document.createElement("button");
  send.type = "submit";
  send.className = "btn btn-primary";
  send.textContent = "Javob yuborish";
  form.append(area, send);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const { error } = await db.from("comments").insert({
      post_id: postId, parent_id: parent.id, body: area.value.trim()
    });
    if (error) return sayComment("Javob yuborilmadi. Qayta urinib ko\'ring.", "error");
    sayComment("Javob qo'shildi.", "ok");
    loadComments();
  });

  box.querySelector(".comment-actions").after(form);
  area.focus();
}


// ---------- 5. O'chirish ----------
async function deleteComment(c) {
  if (!confirm("Izoh o'chirilsinmi?")) return;
  const { error } = await db.from("comments").delete().eq("id", c.id);
  if (error) return sayComment("O'chirilmadi. Qayta urinib ko\'ring.", "error");
  sayComment("Izoh o'chirildi.", "ok");
  loadComments();
}

loadPost();
