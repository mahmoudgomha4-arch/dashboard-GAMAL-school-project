/* ── 1. الاستيراد والتهيئة (IMPORTS & DATA) ── */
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

/* ── 2. الاتصال بقاعدة البيانات (FIREBASE LISTENERS) ── */

// جلب البيانات وتحديث اللوحة تلقائياً عند حدوث أي تغيير
onValue(studentsRef, (snapshot) => {
  const data = snapshot.val();
  students = [];

  if (data) {
    Object.keys(data).forEach((key) => {
      students.push({
        id: key,
        name: data[key].name,
        grade: data[key].grade,
      });
    });
  }
  render();
});

/* ── 3. العمليات الأساسية (CRUD OPERATIONS) ── */

// إضافة طالب جديد
function addStudent() {
  const name = document.getElementById("inName").value.trim();
  const grade = +document.getElementById("inGrade").value;

  if (!name) {
    toast("Enter a student name.", "ℹ️");
    return;
  }
  if (isNaN(grade) || document.getElementById("inGrade").value === "") {
    toast("Enter a grade (0–100).", "ℹ️");
    return;
  }
  if (grade < 0 || grade > 100) {
    toast("Grade must be 0–100.", "⚠️");
    return;
  }

  const newStudentRef = push(studentsRef);
  set(newStudentRef, { name, grade })
    .then(() => {
      document.getElementById("inName").value = "";
      document.getElementById("inGrade").value = "";
      document.getElementById("inName").focus();
      toast(`${name} added!`, "✅");
    })
    .catch(() => toast("Error connecting to Firebase", "❌"));
}

// حذف طالب بواسطة الـ ID
function removeStudent(id) {
  const studentDocRef = ref(db, `students/${id}`);
  remove(studentDocRef)
    .then(() => toast(`Student removed`, "🗑️"))
    .catch(() => toast("Error removing student", "❌"));
}

/* ── 4. الفرز والبحث (SORT & SEARCH) ── */

// تفعيل إضافة الطالب عند الضغط على Enter
function onKey(e) {
  if (e.key === "Enter") addStudent();
}

// تحديد عمود الترتيب (الاسم أو الدرجة)
function setSort(key) {
  if (sortKey === key) sortAsc = !sortAsc;
  else {
    sortKey = key;
    sortAsc = true;
  }
  render();
}

// تحديث قيمة البحث وإعادة الرسم
function handleSearch(v) {
  searchVal = v;
  render();
}

/* ── 5. دالات المساعدة والـ UI (HELPERS) ── */

// تحديد لون الأفاتار بناءً على الحروف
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

// تحديد التقدير والألوان بناءً على الدرجة
function letterGrade(g) {
  if (g >= 90) return { l: "A+", fg: "#00E5FF", bg: "rgba(0,229,255,.12)" };
  if (g >= 80) return { l: "A", fg: "#22D3EE", bg: "rgba(0,229,255,.09)" };
  if (g >= 70) return { l: "B", fg: "#A78BFA", bg: "rgba(124,58,237,.12)" };
  if (g >= 60) return { l: "C", fg: "#F59E0B", bg: "rgba(245,158,11,.12)" };
  if (g >= 50) return { l: "D", fg: "#F97316", bg: "rgba(249,115,22,.12)" };
  return { l: "F", fg: "#F43F5E", bg: "rgba(244,63,94,.12)" };
}

// إظهار الإشعارات الملونة
const toastEl = document.getElementById("toast");
let toastTimer;
function toast(msg, ico = "✅") {
  document.getElementById("toastIco").textContent = ico;
  document.getElementById("toastMsg").textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

// تبديل الوضع الليلي والنهاري
function toggleTheme() {
  const light = document.body.classList.toggle("light");
  document.getElementById("themeIco").textContent = light ? "☀️" : "🌙";
  document.getElementById("themeLabel").textContent = light
    ? "Light Mode"
    : "Dark Mode";
}

// تصدير البيانات إلى ملف CSV
function exportCSV() {
  if (!students.length) {
    toast("No data to export.", "ℹ️");
    return;
  }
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
  a.download = "students.csv";
  a.click();
  URL.revokeObjectURL(url);
  toast("CSV exported!", "📥");
}

/* ── 6. عرض البيانات والرسم (RENDER) ── */
function render() {
  /* أ) الإحصائيات العامة */
  const n = students.length;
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

  /* ب) الفلترة والبحث */
  const q = searchVal.toLowerCase();
  const shown = q
    ? students.filter((s) => s.name.toLowerCase().includes(q))
    : [...students];

  /* ج) الترتيب والفرز */
  shown.sort((a, b) => {
    const av = sortKey === "name" ? a.name.toLowerCase() : a.grade;
    const bv = sortKey === "name" ? b.name.toLowerCase() : b.grade;
    return sortAsc ? (av > bv ? 1 : -1) : av < bv ? 1 : -1;
  });

  document.getElementById("shownCount").textContent = shown.length;

  /* د) رسم الجدول الرئيسي */
  const tbody = document.getElementById("tbody");
  const empty = document.getElementById("emptyState");
  if (!shown.length) {
    tbody.innerHTML = "";
    empty.classList.add("show");
  } else {
    empty.classList.remove("show");
    tbody.innerHTML = shown
      .map((s) => {
        const [fg, bg] = avatarColor(s.name);
        const initials = s.name
          .split(" ")
          .map((w) => w[0])
          .join("")
          .toUpperCase()
          .slice(0, 2);
        const lg = letterGrade(s.grade);
        return `<tr>
        <td>
          <div class="stu-cell">
            <div class="avatar" style="background:${bg};color:${fg}">${initials}</div>
            ${s.name}
          </div>
        </td>
        <td>
          <span class="grade-mono">${s.grade}</span>
          <span class="grade-sub">/100</span>
        </td>
        <td>
          <span class="letter-badge" style="background:${lg.bg};color:${lg.fg}">${lg.l}</span>
        </td>
        <td>
          <span class="status-badge ${s.grade >= 50 ? "pass" : "fail"}">
            ${s.grade >= 50 ? "✓ Pass" : "✗ Fail"}
          </span>
        </td>
        <td>
          <button class="del-btn" onclick="removeStudent('${s.id}')">Remove</button>
        </td>
      </tr>`;
      })
      .join("");
  }

  /* هـ) رسم الرسم البياني للشُعب والدرجات */
  const ranges = [
    { label: "A+ · 90-100", min: 90, max: 101, color: "#00E5FF" },
    { label: "A  · 80-89", min: 80, max: 90, color: "#22D3EE" },
    { label: "B  · 70-79", min: 70, max: 80, color: "#818CF8" },
    { label: "C  · 60-69", min: 60, max: 70, color: "#F59E0B" },
    { label: "D  · 50-59", min: 50, max: 60, color: "#F97316" },
    { label: "F  · 0-49", min: 0, max: 50, color: "#F43F5E" },
  ];

  const counts = ranges.map(
    (r) => students.filter((s) => s.grade >= r.min && s.grade < r.max).length,
  );
  const maxC = Math.max(...counts, 1);

  document.getElementById("chartBody").innerHTML = ranges
    .map((r, i) => {
      const c = counts[i];
      const pct = Math.round((c / maxC) * 100);
      return `<div class="chart-row">
      <span class="chart-label" style="color:${r.color}">${r.label.split("·")[0].trim()}</span>
      <div class="chart-track">
        <div class="chart-fill" style="width:${pct}%;background:linear-gradient(90deg,${r.color}88,${r.color})"></div>
      </div>
      <span class="chart-count ${c ? "has" : ""}">${c}</span>
    </div>`;
    })
    .join("");
}

/* ── 7. ربط الدوال بـ الـ HTML ── */
window.addStudent = addStudent;
window.removeStudent = removeStudent;
window.setSort = setSort;
window.exportCSV = exportCSV;
window.toggleTheme = toggleTheme;
window.handleSearch = handleSearch;
window.onKey = onKey;
