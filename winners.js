const WINNERS_HUB_KEY = "ratu_arena_winners_hub_v1";
const WINNER_CATEGORIES = [
  { key: "MLBB", label: "MLBB", subtitle: "20 Tim → 10 Tim → 5 Tim Beruntun → 4 Tim → Semifinal → Final → 1 Juara" },
  { key: "VALORANT", label: "VALORANT", subtitle: "20 Tim → 10 Tim → 5 Tim Beruntun → 4 Tim → Semifinal → Final → 1 Juara" },
  { key: "PUBG", label: "PUBG", subtitle: "4 Ronde (5 Tim) → Grand Final (4 Tim) → 1 Juara" }
];

let selectedWinnerCategory = "ALL";

function readWinnersHub() {
  try {
    const raw = localStorage.getItem(WINNERS_HUB_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function escapeWinnerText(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderCategorySection(catObj, data) {
  const champion = data && data.champion ? data.champion : null;
  const waiting = data && Array.isArray(data.waitingWinners) ? data.waitingWinners : [];
  const history = data && Array.isArray(data.history) ? data.history : [];

  const championMarkup = champion
    ? `
      <div class="champion-banner">
        <div class="muted">JUARA ${escapeWinnerText(catObj.label)}</div>
        <h2 style="margin:4px 0 6px;">🏆 ${escapeWinnerText(champion)}</h2>
        <div class="muted">Menetap sebagai juara sampai tombol Reset ditekan panitia.</div>
      </div>
    `
    : `<p class="muted">Juara ${escapeWinnerText(catObj.label)}: Belum ada juara final.</p>`;

  const waitingMarkup =
    waiting.length > 0
      ? `
        <h3 style="margin:12px 0 10px;">Menunggu Jadwal Lanjutan (${waiting.length} Tim)</h3>
        <div class="waiting-grid">
          ${waiting
            .map(
              (w) => `
            <div class="waiting-card">
              <strong>${escapeWinnerText(w.team)}</strong>
              <div class="muted">Dari: ${escapeWinnerText(w.stageLabel)}</div>
              <span class="badge-waiting">${escapeWinnerText(w.statusText || "Menunggu Jadwal Lanjutan")}</span>
              <p class="muted" style="margin:8px 0 0;">${escapeWinnerText(w.note || "")}</p>
            </div>
          `
            )
            .join("")}
        </div>
      `
      : `<p class="muted">Tidak ada tim yang sedang menunggu jadwal lanjutan di ${escapeWinnerText(catObj.label)}.</p>`;

  const historyMarkup =
    history.length > 0
      ? `
        <h3 style="margin:16px 0 8px;">Riwayat Pemenang per Ronde</h3>
        <ul class="history-list">
          ${[...history]
            .reverse()
            .map(
              (h) => `
            <li class="history-item">
              <span><strong>${escapeWinnerText(h.team)}</strong> — <span class="muted">${escapeWinnerText(h.stageLabel)}</span></span>
              <span class="muted">${escapeWinnerText(h.note || "")}</span>
            </li>
          `
            )
            .join("")}
        </ul>
      `
      : `<p class="muted">Belum ada pemenang tercatat untuk ${escapeWinnerText(catObj.label)}.</p>`;

  return `
    <section class="division-section" data-category="${escapeWinnerText(catObj.key)}">
      <div class="division-title">
        <h2>${escapeWinnerText(catObj.label)}</h2>
        <span class="muted">${escapeWinnerText(catObj.subtitle)}</span>
      </div>
      ${championMarkup}
      ${waitingMarkup}
      ${historyMarkup}
    </section>
  `;
}

function renderWinnersHub() {
  const container = document.getElementById("winnersContainer");
  if (!container) return;

  const hub = readWinnersHub();
  const targets =
    selectedWinnerCategory === "ALL"
      ? WINNER_CATEGORIES
      : WINNER_CATEGORIES.filter((c) => c.key === selectedWinnerCategory);

  container.innerHTML = targets.map((cat) => renderCategorySection(cat, hub[cat.key])).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("#categoryTabs .cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#categoryTabs .cat-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedWinnerCategory = btn.dataset.cat || "ALL";
      renderWinnersHub();
    });
  });

  renderWinnersHub();
  window.addEventListener("storage", renderWinnersHub);
});