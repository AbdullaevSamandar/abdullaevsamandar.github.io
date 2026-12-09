// ============================================
// files.js: fayllar ro'yxati va yuklab olish (faqat kirganlar uchun)
// ============================================

const filesGate = document.getElementById("files-gate");
const fileList = document.getElementById("file-list");
const filesMsg = document.getElementById("files-msg");

// Bayt sonini odam o'qiydigan ko'rinishga: 1536000 -> "1.5 MB"
function humanSize(bytes) {
  if (!bytes) return "";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) { bytes /= 1024; i++; }
  return bytes.toFixed(i ? 1 : 0) + " " + units[i];
}

sessionReady.then(async () => {
  if (!db) { filesGate.textContent = "Supabase ulanmagan."; return; }
  if (!currentUser) {
    filesGate.replaceChildren("Skriptlarni ko'rish va yuklab olish uchun ", makeLoginLink("kiring yoki ro'yxatdan o'ting"), ".");
    return;
  }

  const { data, error } = await db
    .from("files")
    .select("id, title, description, path, size_bytes, created_at")
    .order("created_at", { ascending: false });

  if (error) { filesGate.textContent = "Fayllarni yuklab bo'lmadi."; return; }
  if (data.length === 0) { filesGate.textContent = "Hozircha skript yo'q. Tez orada qo'shiladi."; return; }

  filesGate.hidden = true;
  fileList.hidden = false;

  data.forEach((file) => {
    const row = document.createElement("div");
    row.className = "admin-row";

    const info = document.createElement("div");
    info.className = "admin-row-info";
    const name = document.createElement("strong");
    name.textContent = file.title;
    const meta = document.createElement("span");
    meta.className = "card-meta";
    meta.textContent = [humanSize(file.size_bytes), new Date(file.created_at).toLocaleDateString("ru-RU")]
      .filter(Boolean).join(" · ");
    info.append(name, meta);
    if (file.description) {
      const desc = document.createElement("span");
      desc.className = "file-desc";
      desc.textContent = file.description;
      info.append(desc);
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-primary btn-download";
    btn.textContent = "Yuklab olish";
    btn.addEventListener("click", () => download(file, btn));

    row.append(info, btn);
    fileList.append(row);
  });
});

// Yopiq (private) fayl uchun 60 soniyalik maxsus havola so'raymiz va ochamiz
async function download(file, btn) {
  btn.disabled = true;
  const { data, error } = await db.storage
    .from("files")
    .createSignedUrl(file.path, 60, { download: true });
  btn.disabled = false;

  if (error) {
    filesMsg.textContent = "Yuklab bo'lmadi. Qayta urinib ko\'ring.";
    filesMsg.className = "auth-message error";
    return;
  }
  location.href = data.signedUrl;   // brauzer faylni yuklab oladi
}
