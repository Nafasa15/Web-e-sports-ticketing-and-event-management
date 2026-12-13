const PANITIA_ACCOUNT = {
  username: "panitia_ratu",
  password: "password_kamu_123"
};

const AUTH_KEY = "ratu_arena_panitia_auth";

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("panitiaLoginForm");
const loginError = document.getElementById("loginError");
const logoutBtn = document.getElementById("logoutBtn");
const resetBtn = document.getElementById("resetTournamentBtn");
const resetStatus = document.getElementById("resetStatus");

function syncPanitiaView() {
  const isLoggedIn = sessionStorage.getItem(AUTH_KEY) === "true";
  loginSection.style.display = isLoggedIn ? "none" : "block";
  dashboardSection.style.display = isLoggedIn ? "block" : "none";
}

loginForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const user = document.getElementById("panitiaUser").value.trim();
  const pass = document.getElementById("panitiaPass").value;

  if (user === PANITIA_ACCOUNT.username && pass === PANITIA_ACCOUNT.password) {
    sessionStorage.setItem(AUTH_KEY, "true");
    loginError.style.display = "none";
    syncPanitiaView();
  } else {
    loginError.textContent = "Username atau password panitia salah.";
    loginError.style.display = "block";
  }
});

logoutBtn.addEventListener("click", function () {
  sessionStorage.removeItem(AUTH_KEY);
  syncPanitiaView();
});

resetBtn.addEventListener("click", function () {
  const startDate = document.getElementById("newStartDate").value;
  if (!startDate) {
    resetStatus.style.color = "#ff5c8a";
    resetStatus.textContent = "Pilih tanggal mulai pertandingan terlebih dahulu.";
    return;
  }

  const yakin = confirm(
    "Yakin ingin memulai pertandingan baru? Data tim & jadwal lama akan direset."
  );
  if (!yakin) return;

  // Sesuaikan key penyimpanan dengan yang dipakai di script.js kamu
  localStorage.removeItem("esport_teams");
  localStorage.setItem(
    "ratu_arena_tournament_config",
    JSON.stringify({
      startDate: startDate,
      dailyStartHour: 13,
      matchesPerDay: 2,
      maxSlotsPerDivision: 20,
      createdAt: new Date().toISOString()
    })
  );

  resetStatus.style.color = "#7ef9c0";
  resetStatus.textContent = `Turnamen baru siap dimulai pada ${startDate} pukul 13:00 WIB.`;
});

syncPanitiaView();

//Batas

// Di panitia.js: saat panitia memilih pemenang match/lobby lalu klik Simpan
const WINNERS_STORAGE_KEY = "ratu_arena_match_winners";

function saveMatchWinner(matchKey, winnerTeamName) {
  const current = JSON.parse(localStorage.getItem(WINNERS_STORAGE_KEY) || "{}");
  current[matchKey] = winnerTeamName;
  localStorage.setItem(WINNERS_STORAGE_KEY, JSON.stringify(current));
}