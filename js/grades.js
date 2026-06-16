/* ══════════════════════════════════════
   GRADES.JS  —  تصميم القائمة الجديد
   ══════════════════════════════════════ */

import { db, studentsRef } from "./firebase-config.js";
import {
  ref,
  set,
  push,
  onValue,
  remove,
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

let students = [];
let sortKey = "name";
let sortAsc = true;
let searchVal = "";

// ── استماع Firebase ──────────────────────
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

// ── إضافة وحذف ──────────────────────────
function addStudent() {
  const name = document.getElementById("inName").value.trim();
  const grade = +document.getElementById("inGrade").value;
  if (!name) return toast("Enter a student name.", "ℹ️");
  if (isNaN(grade) || document.getElementById("inGrade").value === "")
    return toast("Enter a grade (0–100).", "ℹ️");
  if (grade < 0 || grade > 100) return toast("Grade must be 0–100.", "⚠️");

  const newRef = push(studentsRef);
  set(newRef, { name, grade })
    .then(() => {
      document.getElementById("inName").value = "";
      document.getElementById("inGrade").value = "";
      document.getElementById("inName").focus();
      toast(`${name} added!`, "✅");
    })
    .catch(() => toast("Error connecting to Firebase", "❌"));
}

function removeStudent(id) {
  remove(ref(db, `students/${id}`))
    .then(() => toast("Student removed", "🗑️"))
    .catch(() => toast("Error removing student", "❌"));
}

// ── مساعدات الألوان ──────────────────────
const PALETTE = [
  ["#00E5FF", "#003d44"],
  ["#A78BFA", "#2e1b5e"],
  ["#10B981", "#052e1c"],
  ["#F59E0B", "#3b2600"],
  ["#EC4899", "#44002c"],
  ["#3B82F6", "#0b2456"],
  ["#34D399", "#05291e"],
];
function avatarColor(name) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % PALETTE.length;
  return PALETTE[h];
}

function letterGrade(g) {
  if (g >= 90) return { l: "A+", fg: "#00E5FF", bg: "rgba(0,229,255,.15)" };
  if (g >= 80) return { l: "A", fg: "#22D3EE", bg: "rgba(0,229,255,.10)" };
  if (g >= 70) return { l: "B", fg: "#A78BFA", bg: "rgba(124,58,237,.15)" };
  if (g >= 60) return { l: "C", fg: "#F59E0B", bg: "rgba(245,158,11,.15)" };
  if (g >= 50) return { l: "D", fg: "#F97316", bg: "rgba(249,115,22,.15)" };
  return { l: "F", fg: "#F43F5E", bg: "rgba(244,63,94,.15)" };
}

function gradeColor(g) {
  if (g >= 90) return "#00E5FF";
  if (g >= 80) return "#22D3EE";
  if (g >= 70) return "#A78BFA";
  if (g >= 60) return "#F59E0B";
  if (g >= 50) return "#F97316";
  return "#F43F5E";
}

// ── التصدير CSV ──────────────────────────
function exportCSV() {
  if (!students.length) return toast("No data to export.", "ℹ️");
  const header = ["Name", "Grade", "Letter", "Status"];
  const rows = students.map((s) => {
    const lg = letterGrade(s.grade);
    return [s.name, s.grade, lg.l, s.grade >= 50 ? "Pass" : "Fail"];
  });
  const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "grades.csv";
  a.click();
  URL.revokeObjectURL(url);
  toast("CSV exported!", "📥");
}

// ── بحث وفرز ──────────────────────────────
function handleSearch(v) { searchVal = v; render(); }
function setSort(key) {
  if (sortKey === key) sortAsc = !sortAsc;
  else { sortKey = key; sortAsc = true; }
  render();
}
function onKey(e) { if (e.key === "Enter") addStudent(); }

// ── Toast ──────────────────────────────────
const toastEl = document.getElementById("toast");
let toastTimer;
function toast(msg, ico = "✅") {
  document.getElementById("toastIco").textContent = ico;
  document.getElementById("toastMsg").textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

// ── الثيم ──────────────────────────────────
function toggleTheme() {
  const light = document.body.classList.toggle("light");
  document.getElementById("themeIco").textContent = light ? "☀️" : "🌙";
  document.getElementById("themeLabel").textContent = light ? "Light Mode" : "Dark Mode";
}

// ── الرندر الرئيسي (التصميم الجديد) ──────
function render() {
  const n = students.length;
  // إحصائيات
  if (n) {
    const sum = students.reduce((a, s) => a + s.grade, 0);
    const max = Math.max(...students.map((s) => s.grade));
    const min = Math.min(...students.map((s) => s.grade));
    document.getElementById("statCount").textContent = n;
    document.getElementById("statAvg").textContent = (sum / n).toFixed(1);
    document.getElementById("statMax").textContent = max;
    document.getElementById("statMin").textContent = min;
  } else {
    ["statCount", "statAvg", "statMax", "statMin"].forEach((id) => {
      document.getElementById(id).textContent = id === "statCount" ? "0" : "—";
    });
  }

  // فلتر وبحث
  const q = searchVal.toLowerCase();
  let shown = q ? students.filter((s) => s.name.toLowerCase().includes(q)) : [...students];
  shown.sort((a, b) => {
    const av = sortKey === "name" ? a.name.toLowerCase() : a.grade;
    const bv = sortKey === "name" ? b.name.toLowerCase() : b.grade;
    return sortAsc ? (av > bv ? 1 : -1) : av < bv ? 1 : -1;
  });

  document.getElementById("shownCount").textContent = shown.length;

  const list = document.getElementById("gradesList");
  const empty = document.getElementById("emptyState");

  if (!shown.length) {
    list.innerHTML = "";
    empty.classList.add("show");
    return;
  }
  empty.classList.remove("show");

  // بناء القائمة الجديدة
  list.innerHTML = shown
    .map((s) => {
      const [fg, bg] = avatarColor(s.name);
      const initials = s.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
      const lg = letterGrade(s.grade);
      const gColor = gradeColor(s.grade);

      return `
        <div class="grade-row">
          <div class="grade-avatar" style="background:${bg};color:${fg}">${initials}</div>
          <span class="grade-name" title="${s.name}">${s.name}</span>
          <div class="grade-bar-wrap">
            <div class="grade-track">
              <div class="grade-fill" style="width:${s.grade}%;background:${gColor}"></div>
            </div>
            <span class="grade-percent" style="color:${gColor}">${s.grade}</span>
          </div>
          <span class="grade-letter-badge" style="background:${lg.bg};color:${lg.fg}">${lg.l}</span>
          <button class="grade-del-btn" onclick="removeStudent('${s.id}')" title="Remove">✕</button>
        </div>
      `;
    })
    .join("");
}

// ── ربط الدوال بالـ Window ──────────────
window.addStudent   = addStudent;
window.removeStudent = removeStudent;
window.setSort      = setSort;
window.exportCSV    = exportCSV;
window.toggleTheme  = toggleTheme;
window.handleSearch = handleSearch;
window.onKey        = onKey;