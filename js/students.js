/* ══════════════════════════════════════
   STUDENTS.JS  —  قراءة + عرض الطلاب
   ══════════════════════════════════════ */

// ── 1. استيراد Firebase ──────────────────────
import { db, studentsRef } from "./firebase-config.js";
import { onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// ── 2. حالة الصفحة ───────────────────────────
let students = [];
let filter = "all"; // all | pass | fail
let searchVal = "";
let sortKey = "name";
let sortAsc = true;

// ── 3. الاستماع للبيانات من Firebase ─────────
onValue(studentsRef, (snapshot) => {
  const data = snapshot.val();
  students = [];
  if (data) {
    Object.keys(data).forEach((key) => {
      students.push({ id: key, name: data[key].name, grade: data[key].grade });
    });
  }
  render();
});

// ── 4. دوال المساعدة ─────────────────────────

const PALETTE = [
  ["#A78BFA", "#2e1b5e"],
  ["#00E5FF", "#003d44"],
  ["#10B981", "#052e1c"],
  ["#F59E0B", "#3b2600"],
  ["#EC4899", "#44002c"],
  ["#3B82F6", "#0b2456"],
  ["#34D399", "#05291e"],
  ["#F97316", "#431200"],
  ["#818CF8", "#1a1d4e"],
];

function avatarColor(name) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % PALETTE.length;
  return PALETTE[h];
}

function letterGrade(g) {
  if (g >= 90) return { l: "A+", fg: "#00E5FF", bg: "rgba(0,229,255,.12)" };
  if (g >= 80) return { l: "A", fg: "#A78BFA", bg: "rgba(167,139,250,.12)" };
  if (g >= 70) return { l: "B", fg: "#818CF8", bg: "rgba(129,140,248,.12)" };
  if (g >= 60) return { l: "C", fg: "#F59E0B", bg: "rgba(245,158,11,.12)" };
  if (g >= 50) return { l: "D", fg: "#F97316", bg: "rgba(249,115,22,.12)" };
  return { l: "F", fg: "#F43F5E", bg: "rgba(244,63,94,.12)" };
}

function gradeColor(g) {
  if (g >= 90) return "#00E5FF";
  if (g >= 80) return "#A78BFA";
  if (g >= 70) return "#818CF8";
  if (g >= 60) return "#F59E0B";
  if (g >= 50) return "#F97316";
  return "#F43F5E";
}

// ── 5. الرسم الرئيسي ─────────────────────────
function render() {
  const n = students.length;
  const pass = students.filter((s) => s.grade >= 50).length;
  const fail = n - pass;
  const avg = n
    ? (students.reduce((a, s) => a + s.grade, 0) / n).toFixed(1)
    : "—";
  const top = n ? Math.max(...students.map((s) => s.grade)) : "—";

  // ا) تحديث الإحصائيات
  document.getElementById("qsTotal").textContent = n;
  document.getElementById("qsPass").textContent = pass;
  document.getElementById("qsFail").textContent = fail;
  document.getElementById("qsAvg").textContent = avg;
  document.getElementById("qsTop").textContent = top;
  document.getElementById("totalPill").textContent =
    `${n} student${n !== 1 ? "s" : ""}`;

  // ب) ترتيب الطلاب حسب الدرجة للـ Rank
  const ranked = [...students].sort((a, b) => b.grade - a.grade);

  // ج) تطبيق الفلتر والبحث
  let shown = [...students];
  if (filter === "pass") shown = shown.filter((s) => s.grade >= 50);
  if (filter === "fail") shown = shown.filter((s) => s.grade < 50);
  const q = searchVal.toLowerCase().trim();
  if (q) shown = shown.filter((s) => s.name.toLowerCase().includes(q));

  // د) الترتيب
  shown.sort((a, b) => {
    let av, bv;
    if (sortKey === "name") {
      av = a.name.toLowerCase();
      bv = b.name.toLowerCase();
    } else if (sortKey === "grade") {
      av = a.grade;
      bv = b.grade;
    } else {
      av = ranked.findIndex((r) => r.id === a.id);
      bv = ranked.findIndex((r) => r.id === b.id);
    }
    return sortAsc ? (av > bv ? 1 : -1) : av < bv ? 1 : -1;
  });

  const grid = document.getElementById("cardsGrid");
  const empty = document.getElementById("emptyState");

  if (!shown.length) {
    grid.innerHTML = "";
    empty.classList.add("show");
    return;
  }
  empty.classList.remove("show");

  // هـ) رسم الكروت
  grid.innerHTML = shown
    .map((s, idx) => {
      const rank = ranked.findIndex((r) => r.id === s.id) + 1;
      const [fg, bg] = avatarColor(s.name);
      const initials = s.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
      const lg = letterGrade(s.grade);
      const gColor = gradeColor(s.grade);
      const pass = s.grade >= 50;
      // تأخير الأنيميشن بناءً على الترتيب
      const delay = Math.min(idx * 0.04, 0.4).toFixed(2);
      return `
    <div class="stu-card" style="animation-delay:${delay}s;--c1:${gColor}55;--c2:${gColor}">
      <div class="card-top">
        <div class="card-avatar" style="background:${bg};color:${fg}">${initials}</div>
        <div class="card-info">
          <div class="card-name">${s.name}</div>
          <div class="card-rank">Rank <span class="rank-num">#${rank}</span> of ${n}</div>
        </div>
      </div>
      <div class="card-grade-row">
        <div style="display:flex;align-items:flex-end;gap:4px">
          <span class="card-grade-num" style="color:${gColor}">${s.grade}</span>
          <span class="card-grade-sub">/100</span>
        </div>
        <div class="card-badge" style="background:${lg.bg};color:${lg.fg}">${lg.l}</div>
      </div>
      <div class="card-bar">
        <div class="card-bar-fill" style="width:${s.grade}%;background:linear-gradient(90deg,${gColor}66,${gColor})"></div>
      </div>
      <div class="card-status-row">
        <span class="status-badge ${pass ? "pass" : "fail"}">${pass ? "✓ Passing" : "✗ Failing"}</span>
        <span class="card-letter-sm">Letter Grade: ${lg.l}</span>
      </div>
    </div>`;
    })
    .join("");
}

// ── 6. التحكم في الفلتر والبحث والترتيب ──────
function handleSearch(v) {
  searchVal = v;
  render();
}

function setFilter(f, btn) {
  filter = f;
  document
    .querySelectorAll(".ftab")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  render();
}

function setSort(key, btn) {
  if (sortKey === key) sortAsc = !sortAsc;
  else {
    sortKey = key;
    sortAsc = true;
  }
  document
    .querySelectorAll(".sort-btn")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  render();
}

// ── 7. الثيم ──────────────────────────────────
function toggleTheme() {
  const light = document.body.classList.toggle("light");
  document.getElementById("themeIco").textContent = light ? "☀️" : "🌙";
  document.getElementById("themeLabel").textContent = light
    ? "Light Mode"
    : "Dark Mode";
}

// ── 8. Toast ──────────────────────────────────
const toastEl = document.getElementById("toast");
let toastTimer;
function toast(msg, ico = "✅") {
  document.getElementById("toastIco").textContent = ico;
  document.getElementById("toastMsg").textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

// ── 9. تصدير للـ HTML ──────────────────────────
window.handleSearch = handleSearch;
window.setFilter = setFilter;
window.setSort = setSort;
window.toggleTheme = toggleTheme;
