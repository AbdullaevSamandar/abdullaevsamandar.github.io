// ============================================
// blog.js: blog postlarini bazadan o'qib, sahifaga chiqaradi
// Bazada hali post bo'lmasa, HTML'dagi namuna kartalar qoladi
// ============================================

// data-posts belgisi bor joyga postlar chiqadi (blog sahifasi va bosh sahifadagi "Blogdan")
const blogGrid = document.querySelector("[data-posts]");

async function loadBlog() {
  if (!db || !blogGrid) return;

  // RLS tufayli bu yerga faqat e'lon qilingan postlar keladi
  const { data, error } = await db
    .from("posts")
    .select("id, title, body, created_at")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(Number(blogGrid.dataset.limit) || 100);   // data-limit bo'lsa, shuncha post

  if (error || !data || data.length === 0) return;   // namuna kartalar qolaveradi

  blogGrid.replaceChildren();
  data.forEach((post) => {
    const card = document.createElement("article");
    card.className = "card";

    const date = document.createElement("p");
    date.className = "card-meta";
    date.textContent = new Date(post.created_at).toLocaleDateString("ru-RU");

    const title = document.createElement("h3");
    const link = document.createElement("a");
    link.href = "post.html?id=" + post.id;   // bosilsa to'liq maqola va izohlar ochiladi
    link.textContent = post.title;           // textContent: xavfsiz, HTML sifatida ishlamaydi
    title.append(link);

    const body = document.createElement("p");
    body.className = "post-body";
    // Kartada matnning faqat boshi. To'liq matn post.html sahifasida
    const short = post.body.length > 160;
    body.textContent = short ? post.body.slice(0, 160) + "..." : post.body;

    card.append(date, title, body);
    blogGrid.append(card);
  });
}

loadBlog();
