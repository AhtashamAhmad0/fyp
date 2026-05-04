// ============================================================
// Shared utility functions — import from both Home.jsx & Folder.jsx
// ============================================================

export const getFileMimeType = (fileName) => {
  const extension = fileName?.split(".").pop()?.toLowerCase();
  const mimeTypes = {
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
    gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
    bmp: "image/bmp", ico: "image/x-icon",
    pdf: "application/pdf",
    txt: "text/plain", csv: "text/csv", html: "text/html",
    htm: "text/html", xml: "text/xml", json: "application/json",
    md: "text/markdown",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    mp4: "video/mp4", webm: "video/webm", ogg: "video/ogg",
    mov: "video/quicktime", avi: "video/x-msvideo",
    mp3: "audio/mpeg", wav: "audio/wav", aac: "audio/aac",
    zip: "application/zip", rar: "application/x-rar-compressed",
  };
  return mimeTypes[extension] || "application/octet-stream";
};

// ── Avatar helpers ──────────────────────────────────────────
const avatarColors = [
  "bg-red-500", "bg-orange-500", "bg-amber-500", "bg-yellow-500",
  "bg-lime-500", "bg-green-500", "bg-emerald-500", "bg-teal-500",
  "bg-cyan-500", "bg-sky-500", "bg-blue-500", "bg-indigo-500",
  "bg-violet-500", "bg-purple-500", "bg-pink-500",
];

export const getAvatarColor = (name = "U") => {
  const safe = name?.trim() || "User";
  let hash = 5381;
  for (let i = 0; i < safe.length; i++) hash = (hash * 33) ^ safe.charCodeAt(i);
  return avatarColors[Math.abs(hash) % avatarColors.length];
};

export const getInitials = (name = "") => {
  const safe = name?.trim();
  if (!safe) return "U";
  return safe.split(" ").filter(Boolean).map((n) => n[0]).join("").toUpperCase().slice(0, 2);
};

// ── Format file size ────────────────────────────────────────
export const formatSize = (bytes) => {
  if (!bytes || bytes === 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
};

// ── Format date/time ────────────────────────────────────────
export const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString();
};
export const formatTime = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleTimeString();
};