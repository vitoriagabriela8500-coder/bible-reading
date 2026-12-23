"use strict";
/* Bible reading — versão web (PWA)
   Plano: 365 dias, 23/12/2026 a 22/12/2027, ordem cronológica (plan.js).
   Dados salvos em localStorage neste aparelho. */

const START_UTC = Date.UTC(2026, 11, 23); // 23 de dezembro de 2026
const TOTAL_DAYS = PLAN.length;           // 365
const TOTAL_CHAPTERS = PLAN.reduce((n, d) => n + d.length, 0); // 1189
const STORAGE_KEY = "bible-reading-v1";
const MONTHS = ["janeiro","fevereiro","março","abril","maio","junho","julho",
                "agosto","setembro","outubro","novembro","dezembro"];

/* ---------------- datas ---------------- */
const DAY_MS = 86400000;
function dateOfIndex(i) { return new Date(START_UTC + i * DAY_MS); }
function isoOfIndex(i) { return dateOfIndex(i).toISOString().slice(0, 10); }
function indexOfISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - START_UTC) / DAY_MS);
}
function todayISO() {
  const param = new URLSearchParams(location.search).get("date");
  if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) return param; // p/ testes
  const now = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
const TODAY_ISO = todayISO();
const TODAY_IDX = indexOfISO(TODAY_ISO);
function fmtDate(i, withYear) {
  const d = dateOfIndex(i);
  const base = `${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()]}`;
  return withYear ? `${base} de ${d.getUTCFullYear()}` : base;
}

/* ---------------- estado ---------------- */
function defaultState() {
  return { read: {}, notes: {}, freezes: 2, frozen: {}, awarded: {} };
}
let state = defaultState();
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && typeof saved === "object") state = Object.assign(defaultState(), saved);
} catch (e) { /* mantém o padrão */ }
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

const chapterId = (book, ch) => `${book}|${ch}`;
const isRead = (book, ch) => !!state.read[chapterId(book, ch)];
const dayComplete = (i) => i >= 0 && i < TOTAL_DAYS && PLAN[i].every(([b, c]) => isRead(b, c));
const dayFrozen = (i) => !!state.frozen[isoOfIndex(i)];

/* "Gênesis 1–4", "1 Samuel 28–31; Salmos 18", "Salmos 7, 27, 31" */
function dayLabel(i) {
  const groups = [];
  for (const [book, ch] of PLAN[i]) {
    const g = groups[groups.length - 1];
    if (g && g.book === book) g.chs.push(ch);
    else groups.push({ book, chs: [ch] });
  }
  return groups.map(({ book, chs }) => {
    const runs = [];
    for (const c of chs) {
      const r = runs[runs.length - 1];
      if (r && c === r[1] + 1) r[1] = c;
      else runs.push([c, c]);
    }
    const parts = runs.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(", ");
    return `${book} ${parts}`;
  }).join("; ");
}
function chapterName(book, ch) {
  return book === "Salmos" ? `Salmo ${ch}` : `${book} ${ch}`;
}

/* ---------------- ofensiva e congelamentos ---------------- */
function streakInfo() {
  let end = Math.min(TODAY_IDX, TOTAL_DAYS - 1);
  if (end < 0) return { count: 0, end: -1 };
  if (!(dayComplete(end) || dayFrozen(end))) end -= 1; // hoje ainda em aberto
  let count = 0;
  for (let i = end; i >= 0 && (dayComplete(i) || dayFrozen(i)); i--) count++;
  return { count, end };
}
/* Ao abrir o app, dias passados perdidos consomem um congelamento
   automaticamente, se a ofensiva estava viva no dia anterior. */
function autoFreezeMissedDays() {
  const used = [];
  const lastPast = Math.min(TODAY_IDX, TOTAL_DAYS) - 1;
  for (let i = 0; i <= lastPast; i++) {
    if (dayComplete(i) || dayFrozen(i)) continue;
    const streakAlive = i > 0 && (dayComplete(i - 1) || dayFrozen(i - 1));
    if (streakAlive && state.freezes > 0) {
      state.freezes -= 1;
      state.frozen[isoOfIndex(i)] = "auto";
      used.push(i);
    }
  }
  if (used.length) save();
  return used;
}
function maybeAwardFreeze() {
  const { count, end } = streakInfo();
  if (count > 0 && count % 7 === 0) {
    const key = `${isoOfIndex(end)}:${count}`;
    if (!state.awarded[key]) {
      state.awarded[key] = true;
      state.freezes += 1;
      save();
      renderStats();
      toast(`🎉 ${count} dias de ofensiva! Você ganhou +1 congelamento.`);
      return true;
    }
  }
  return false;
}

/* ---------------- interface: geral ---------------- */
const $ = (sel) => document.querySelector(sel);
let toastTimer = null;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3400);
}
function chaptersHTML(i) {
  return `<ul class="chapters">` + PLAN[i].map(([book, ch]) => `
    <li><label>
      <input type="checkbox" data-day="${i}" data-book="${book}" data-ch="${ch}" ${isRead(book, ch) ? "checked" : ""}>
      <span>${chapterName(book, ch)}</span>
    </label></li>`).join("") + `</ul>`;
}
function syncCheckboxes(i) {
  document.querySelectorAll(`input[type="checkbox"][data-day="${i}"]`).forEach((box) => {
    box.checked = isRead(box.dataset.book, Number(box.dataset.ch));
  });
  const row = document.getElementById(`day-${i}`);
  if (row) row.classList.toggle("is-complete", dayComplete(i));
  document.querySelectorAll(`[data-badge-day="${i}"]`).forEach((badge) => {
    badge.innerHTML = dayBadgeHTML(i);
  });
}
function dayBadgeHTML(i) {
  if (dayComplete(i)) return `<span class="badge">✓ concluído</span>`;
  if (dayFrozen(i)) return `<span class="badge frozen">❄️ congelado</span>`;
  return "";
}

function renderStats() {
  const readCount = Object.keys(state.read).filter((k) => state.read[k]).length;
  const pct = Math.round((readCount / TOTAL_CHAPTERS) * 100);
  $("#streak-num").textContent = streakInfo().count;
  $("#freeze-num").textContent = state.freezes;
  let doneDays = 0;
  for (let i = 0; i < TOTAL_DAYS; i++) if (dayComplete(i)) doneDays++;
  $("#done-num").textContent = doneDays;
  $("#progress-text").textContent =
    `${readCount.toLocaleString("pt-BR")} de ${TOTAL_CHAPTERS.toLocaleString("pt-BR")} capítulos · ${pct}%`;
  $("#progress-fill").style.width = pct + "%";
  $("#progress-bar-wrap").setAttribute("aria-valuenow", pct);

  const btn = $("#freeze-today");
  const hint = $("#freeze-hint");
  if (TODAY_IDX < 0) {
    btn.disabled = true;
    hint.textContent = "O plano começa em 23 de dezembro de 2026.";
  } else if (TODAY_IDX >= TOTAL_DAYS) {
    btn.disabled = true;
    hint.textContent = "O plano terminou em 22 de dezembro de 2027. Parabéns pela jornada! 🎉";
  } else if (dayComplete(TODAY_IDX)) {
    btn.disabled = true;
    hint.textContent = "Leitura de hoje concluída — ofensiva protegida. 🔥";
  } else if (dayFrozen(TODAY_IDX)) {
    btn.disabled = true;
    hint.textContent = "Hoje já está congelado. Sua ofensiva está a salvo. ❄️";
  } else if (state.freezes <= 0) {
    btn.disabled = true;
    hint.textContent = "Você está sem congelamentos. Ganhe mais 1 a cada 7 dias de ofensiva.";
  } else {
    btn.disabled = false;
    hint.textContent = `Você tem ${state.freezes} ${state.freezes === 1 ? "congelamento" : "congelamentos"}.`;
  }
}

function renderToday() {
  const card = $("#today-card");
  let i, heading;
  if (TODAY_IDX < 0) {
    i = 0;
    heading = `Primeira leitura · começa em ${fmtDate(0, true)}`;
  } else if (TODAY_IDX >= TOTAL_DAYS) {
    i = TOTAL_DAYS - 1;
    heading = `Última leitura · ${fmtDate(i, true)}`;
  } else {
    i = TODAY_IDX;
    heading = `Leitura de hoje · ${fmtDate(i, true)}`;
  }
  card.innerHTML = `
    <p class="reading-date">${heading}</p>
    <h2 class="reading-title">${dayLabel(i)} <span class="day-badge" data-badge-day="${i}">${dayBadgeHTML(i)}</span></h2>
    <p class="reading-label">Dia ${i + 1} de ${TOTAL_DAYS} · marque cada capítulo ao terminar de ler.</p>
    ${chaptersHTML(i)}
    <div class="today-actions">
      <button class="btn btn-soft" type="button" id="note-today">✏️ Anotar sobre este dia</button>
    </div>`;
  $("#note-today").addEventListener("click", () => {
    selectNoteDay(i);
    switchTab("notas");
  });
}

/* ---------------- interface: plano ---------------- */
function renderPlan() {
  const wrap = $("#plan-list");
  let html = "";
  let currentMonth = "";
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const d = dateOfIndex(i);
    const monthKey = `${MONTHS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
    if (monthKey !== currentMonth) {
      currentMonth = monthKey;
      html += `<h2 class="month-title">${monthKey}</h2>`;
    }
    html += `
      <article class="day-row ${i === TODAY_IDX ? "is-today" : ""} ${dayComplete(i) ? "is-complete" : ""}" id="day-${i}">
        <div class="day-head">
          <span class="day-date">${fmtDate(i)} <span class="day-badge" data-badge-day="${i}">${dayBadgeHTML(i)}</span></span>
          <span class="day-label">${dayLabel(i)}</span>
        </div>
        ${chaptersHTML(i)}
      </article>`;
  }
  wrap.innerHTML = html;
}

/* ---------------- interface: notas / calendário ---------------- */
const FIRST_MONTH = { y: 2026, m: 11 };  // dezembro de 2026
const LAST_MONTH = { y: 2027, m: 11 };   // dezembro de 2027
let calMonth = (() => {
  const i = Math.min(Math.max(TODAY_IDX, 0), TOTAL_DAYS - 1);
  const d = dateOfIndex(i);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
})();
let selectedNoteIdx = Math.min(Math.max(TODAY_IDX, 0), TOTAL_DAYS - 1);

function renderCalendar() {
  $("#cal-title").textContent = `${MONTHS[calMonth.m]} de ${calMonth.y}`;
  $("#cal-prev").disabled = calMonth.y === FIRST_MONTH.y && calMonth.m === FIRST_MONTH.m;
  $("#cal-next").disabled = calMonth.y === LAST_MONTH.y && calMonth.m === LAST_MONTH.m;
  const first = new Date(Date.UTC(calMonth.y, calMonth.m, 1));
  const daysInMonth = new Date(Date.UTC(calMonth.y, calMonth.m + 1, 0)).getUTCDate();
  let html = "";
  for (let s = 0; s < first.getUTCDay(); s++) html += `<span class="cal-day empty"></span>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${calMonth.y}-${String(calMonth.m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const i = indexOfISO(iso);
    const inPlan = i >= 0 && i < TOTAL_DAYS;
    const hasNote = inPlan && !!(state.notes[iso] && state.notes[iso].trim());
    html += `<button type="button" class="cal-day ${iso === TODAY_ISO ? "is-today" : ""} ${i === selectedNoteIdx ? "selected" : ""}"
      data-note-day="${i}" ${inPlan ? "" : "disabled"}
      aria-label="${d} de ${MONTHS[calMonth.m]}${hasNote ? ", com anotação" : ""}">
      ${d}${inPlan && dayComplete(i) ? `<span class="done-mark">✓</span>` : ""}${hasNote ? `<span class="dot"></span>` : ""}
    </button>`;
  }
  $("#cal-grid").innerHTML = html;
}
function renderNoteEditor() {
  const i = selectedNoteIdx;
  const iso = isoOfIndex(i);
  const note = state.notes[iso] || "";
  $("#note-editor").innerHTML = `
    <p class="reading-date">${fmtDate(i, true)}</p>
    <h2 class="reading-title" style="font-size:1.35rem">${dayLabel(i)}</h2>
    <p class="reading-label">Pensamentos, dúvidas e comentários sobre a leitura deste dia.</p>
    <textarea id="note-text" placeholder="Escreva sua anotação aqui…" aria-label="Anotação de ${fmtDate(i, true)}"></textarea>
    <div class="note-meta"><span id="note-saved">${note ? "Salvo automaticamente" : ""}</span><span id="note-count"></span></div>`;
  const ta = $("#note-text");
  ta.value = note;
  const updateCount = () => { $("#note-count").textContent = ta.value.length ? `${ta.value.length} caracteres` : ""; };
  updateCount();
  ta.addEventListener("input", () => {
    if (ta.value.trim()) state.notes[iso] = ta.value;
    else delete state.notes[iso];
    save();
    $("#note-saved").textContent = "Salvo automaticamente ✓";
    updateCount();
    renderCalendarDots();
  });
}
function renderCalendarDots() { renderCalendar(); }
function selectNoteDay(i) {
  selectedNoteIdx = i;
  const d = dateOfIndex(i);
  calMonth = { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  renderCalendar();
  renderNoteEditor();
}

/* ---------------- ações ---------------- */
function onToggleChapter(box) {
  const i = Number(box.dataset.day);
  const id = chapterId(box.dataset.book, Number(box.dataset.ch));
  const wasComplete = dayComplete(i);
  if (box.checked) state.read[id] = true;
  else delete state.read[id];
  save();
  syncCheckboxes(i);
  renderStats();

  if (!wasComplete && dayComplete(i)) {
    if (dayFrozen(i)) {
      delete state.frozen[isoOfIndex(i)];
      state.freezes += 1;
      save();
      renderStats();
      syncCheckboxes(i);
      toast("Leitura concluída! O congelamento deste dia foi devolvido. ❄️");
    } else if (!maybeAwardFreeze()) {
      toast(i === TODAY_IDX ? "Leitura de hoje concluída! 🔥" : "Dia concluído! ✓");
    }
    renderCalendar();
  }
}
document.addEventListener("change", (e) => {
  if (e.target.matches('input[type="checkbox"][data-day]')) onToggleChapter(e.target);
});

$("#freeze-today").addEventListener("click", () => {
  if (TODAY_IDX < 0 || TODAY_IDX >= TOTAL_DAYS) return;
  if (dayComplete(TODAY_IDX) || dayFrozen(TODAY_IDX) || state.freezes <= 0) return;
  if (!confirm("Usar 1 congelamento para proteger a ofensiva de hoje?")) return;
  state.freezes -= 1;
  state.frozen[TODAY_ISO] = "manual";
  save();
  renderStats();
  syncCheckboxes(TODAY_IDX);
  toast("Hoje congelado. Sua ofensiva está a salvo. ❄️");
});

$("#go-today").addEventListener("click", () => {
  const i = Math.min(Math.max(TODAY_IDX, 0), TOTAL_DAYS - 1);
  document.getElementById(`day-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
});
$("#cal-prev").addEventListener("click", () => {
  calMonth.m -= 1;
  if (calMonth.m < 0) { calMonth.m = 11; calMonth.y -= 1; }
  renderCalendar();
});
$("#cal-next").addEventListener("click", () => {
  calMonth.m += 1;
  if (calMonth.m > 11) { calMonth.m = 0; calMonth.y += 1; }
  renderCalendar();
});
$("#cal-grid").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-note-day]");
  if (btn && !btn.disabled) selectNoteDay(Number(btn.dataset.noteDay));
});

/* ---------------- backup ---------------- */
$("#export-btn").addEventListener("click", () => {
  const payload = { app: "bible-reading", version: 1, exportedAt: new Date().toISOString(), data: state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bible-reading-backup-${todayISO()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast("Backup baixado. Guarde bem esse arquivo. 🌿");
});
$("#import-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const data = parsed && parsed.data ? parsed.data : parsed;
    if (!data || typeof data !== "object" || typeof data.read !== "object" || typeof data.notes !== "object") {
      throw new Error("formato inválido");
    }
    if (!confirm("Importar este backup? Os dados atuais deste aparelho serão substituídos.")) return;
    state = Object.assign(defaultState(), data);
    save();
    renderAll();
    toast("Backup importado com sucesso. 🌿");
  } catch (err) {
    toast("Não consegui ler esse arquivo. Confira se é um backup do Bible reading.");
  }
});
$("#reset-btn").addEventListener("click", () => {
  if (!confirm("Apagar todas as marcações, anotações e a ofensiva deste aparelho?")) return;
  if (!confirm("Tem certeza? Isso não tem volta (a não ser com um backup).")) return;
  state = defaultState();
  save();
  renderAll();
  toast("Tudo apagado. Um novo começo. 🌱");
});

/* ---------------- abas ---------------- */
function switchTab(name) {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.id === `tab-${name}`));
  document.querySelectorAll("#tabbar button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  window.scrollTo({ top: 0 });
}
document.querySelectorAll("#tabbar button").forEach((b) => {
  b.addEventListener("click", () => switchTab(b.dataset.tab));
});

/* ---------------- início ---------------- */
function renderAll() {
  renderStats();
  renderToday();
  renderPlan();
  renderCalendar();
  renderNoteEditor();
}
const autoUsed = autoFreezeMissedDays();
renderAll();
if (autoUsed.length) {
  const when = autoUsed.map((i) => fmtDate(i)).join(", ");
  toast(`❄️ Congelamento usado automaticamente para ${when}. Ofensiva protegida!`);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* offline é um bônus */ });
  });
}
