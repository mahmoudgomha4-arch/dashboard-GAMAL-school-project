/* ══════════════════════════════════════
   REPORTS.JS  —  تحليلات وتقارير متقدمة
   ══════════════════════════════════════ */

import { db, studentsRef } from "./firebase-config.js";
import { onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

let students = [];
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

// ── مساعدات الألوان والتقديرات ──────────
function letterGrade(g) {
  if (g >= 90) return { l: "A+", color: "#00E5FF", status: "Excellent" };
  if (g >= 80) return { l: "A", color: "#22D3EE", status: "Very Good" };
  if (g >= 70) return { l: "B", color: "#A78BFA", status: "Good" };
  if (g >= 60) return { l: "C", color: "#F59E0B", status: "Fair" };
  if (g >= 50) return { l: "D", color: "#F97316", status: "Pass" };
  return { l: "F", color: "#F43F5E", status: "Fail" };
}

function gradeColor(g) {
  if (g >= 90) return "#00E5FF";
  if (g >= 80) return "#22D3EE";
  if (g >= 70) return "#A78BFA";
  if (g >= 60) return "#F59E0B";
  if (g >= 50) return "#F97316";
  return "#F43F5E";
}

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

// ── التصدير ──────────────────────────────
function exportReport() {
  if (!students.length) return toast("No data to export.", "ℹ️");
  const header = ["Name", "Grade", "Letter", "Status"];
  const rows = students.map((s) => {
    const lg = letterGrade(s.grade);
    return [s.name, s.grade, lg.l, lg.status];
  });
  const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "report.csv";
  a.click();
  URL.revokeObjectURL(url);
  toast("Report exported!", "📥");
}

// ── بحث ──────────────────────────────────
function handleSearch(v) { searchVal = v; render(); }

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

// ── الرندر الرئيسي ──────────────────────
function render() {
  const n = students.length;

  // 1. الإحصائيات العليا
  if (n) {
    const pass = students.filter((s) => s.grade >= 50);
    const fail = students.filter((s) => s.grade < 50);
    const passCount = pass.length;
    const failCount = fail.length;
    const passRate = Math.round((passCount / n) * 100);
    const failRate = Math.round((failCount / n) * 100);
    const avg = (students.reduce((a, s) => a + s.grade, 0) / n).toFixed(1);

    document.getElementById("rTotal").textContent = n;
    document.getElementById("rPassRate").textContent = passRate + "%";
    document.getElementById("rPassCount").textContent = `${passCount} passing`;
    document.getElementById("rFailRate").textContent = failRate + "%";
    document.getElementById("rFailCount").textContent = `${failCount} failing`;
    document.getElementById("rAvg").textContent = avg;

    // 2. الدائري (Donut)
    const circumference = 2 * Math.PI * 20; // r=20
    const passOffset = ((100 - passRate) / 100) * circumference;
    const failOffset = ((100 - (passRate + failRate)) / 100) * circumference;

    const donutPass = document.getElementById("donutPass");
    const donutFail = document.getElementById("donutFail");
    if (passCount > 0) {
      donutPass.style.strokeDasharray = `${(passRate / 100) * circumference} ${circumference}`;
      donutPass.style.strokeDashoffset = "0";
    } else {
      donutPass.style.strokeDasharray = "0 " + circumference;
    }
    if (failCount > 0) {
      donutFail.style.strokeDasharray = `${(failRate / 100) * circumference} ${circumference}`;
      donutFail.style.strokeDashoffset = `-${(passRate / 100) * circumference}`;
    } else {
      donutFail.style.strokeDasharray = "0 " + circumference;
    }
    document.getElementById("donutPercent").textContent = passRate + "%";

    // 3. أشرطة التوزيع (A+, A, B, C, D, F)
    const ranges = [
      { label: "A+", min: 90, max: 101, color: "#00E5FF" },
      { label: "A",  min: 80, max: 90,  color: "#22D3EE" },
      { label: "B",  min: 70, max: 80,  color: "#A78BFA" },
      { label: "C",  min: 60, max: 70,  color: "#F59E0B" },
      { label: "D",  min: 50, max: 60,  color: "#F97316" },
      { label: "F",  min: 0,  max: 50,  color: "#F43F5E" },
    ];
    const counts = ranges.map((r) =>
      students.filter((s) => s.grade >= r.min && s.grade < r.max).length
    );
    const maxC = Math.max(...counts, 1);

    document.getElementById("distBars").innerHTML = ranges
      .map((r, i) => {
        const c = counts[i];
        const pct = Math.round((c / maxC) * 100);
        return `<div class="dist-row">
          <span class="dist-label" style="color:${r.color}">${r.label}</span>
          <div class="dist-track">
            <div class="dist-fill" style="width:${pct}%;background:${r.color}">${c > 0 ? c : ''}</div>
          </div>
          <span class="dist-count">${c}</span>
        </div>`;
      })
      .join("");

    // 4. قائمة المتصدرين (Top 5)
    const sorted = [...students].sort((a, b) => b.grade - a.grade);
    const top5 = sorted.slice(0, 5);
    const medals = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣"];
    const rankClasses = ["gold", "silver", "bronze", "", ""];

    document.getElementById("leaderboard").innerHTML = top5
      .map((s, idx) => {
        const [fg, bg] = avatarColor(s.name);
        const initials = s.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
        const lg = letterGrade(s.grade);
        return `<div class="lb-row">
          <span class="lb-rank ${rankClasses[idx] || ''}">${medals[idx] || '#' + (idx+1)}</span>
          <div class="lb-avatar" style="background:${bg};color:${fg}">${initials}</div>
          <span class="lb-name">${s.name}</span>
          <span class="lb-grade" style="color:${gradeColor(s.grade)}">${s.grade}</span>
          <span class="lb-badge" style="background:${lg.color}22;color:${lg.color}">${lg.l}</span>
        </div>`;
      })
      .join("");

    // 5. جدول ملخص التقديرات
    const summaryData = ranges.map((r) => {
      const c = students.filter((s) => s.grade >= r.min && s.grade < r.max).length;
      const pct = n ? Math.round((c / n) * 100) : 0;
      const lg = letterGrade(r.min);
      return { ...r, count: c, pct, status: lg.status };
    });

    document.getElementById("summaryBody").innerHTML = summaryData
      .map((item) => {
        const statusColor = item.status === "Fail" ? "var(--rose)" : "var(--green)";
        return `<tr>
          <td><span class="grade-badge" style="background:${item.color}22;color:${item.color}">${item.label}</span></td>
          <td>${item.min}–${item.max === 101 ? '100' : item.max-1}</td>
          <td><strong>${item.count}</strong></td>
          <td>${item.pct}%</td>
          <td><span class="status-tag" style="background:${statusColor}22;color:${statusColor}">${item.status}</span></td>
        </tr>`;
      })
      .join("");

  } else {
    // حالة عدم وجود بيانات
    ["rTotal", "rPassRate", "rFailRate", "rAvg"].forEach((id) => {
      document.getElementById(id).textContent = id === "rTotal" ? "0" : "—";
    });
    document.getElementById("rPassCount").textContent = "0 passing";
    document.getElementById("rFailCount").textContent = "0 failing";
    document.getElementById("donutPercent").textContent = "0%";
    document.getElementById("distBars").innerHTML =
      '<div style="color:var(--muted);padding:20px 0;text-align:center">No data available</div>';
    document.getElementById("leaderboard").innerHTML =
      '<div style="color:var(--muted);padding:12px 0;text-align:center">No students yet</div>';
    document.getElementById("summaryBody").innerHTML =
      '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:20px">No data</td></tr>';
    // Reset donut
    const circ = 2 * Math.PI * 20;
    document.getElementById("donutPass").style.strokeDasharray = "0 " + circ;
    document.getElementById("donutFail").style.strokeDasharray = "0 " + circ;
  }
}

// ── ربط الدوال بالـ Window ──────────────
window.toggleTheme = toggleTheme;
window.handleSearch = handleSearch;
window.exportReport = exportReport;