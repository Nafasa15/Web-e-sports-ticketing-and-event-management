// Data awal divisi turnamen (Object Array)
const gameDivisions = [
  {
    id: "mlbb",
    name: "Mobile Legends: Bang Bang",
    genre: "MOBA 5v5",
    prizePool: "Rp 10.000.000",
    maxSlots: 20,
    date: "12 Desember 2026",
    image: "../images/MobileLegend.jpeg"
  },
  {
    id: "valorant",
    name: "VALORANT",
    genre: "Tactical FPS 5v5",
    prizePool: "Rp 12.000.000",
    maxSlots: 20,
    date: "13 Desember 2026",
    image: "../images/VALORANT.jpeg"
  },
  {
    id: "pubgm",
    name: "PUBG Mobile",
    genre: "Battle Royale Squad",
    prizePool: "Rp 8.000.000",
    maxSlots: 20,
    date: "14 Desember 2026",
    image: "../images/PUBG.jpeg"
  }
];


// Fungsi inisialisasi LocalStorage
//JavaScript Function
function initStorage() {
//JavaScript 
  if (!localStorage.getItem("esport_teams")) {
    localStorage.setItem("esport_teams", JSON.stringify(defaultTeams));
  }
  if (!localStorage.getItem("esport_tickets")) {
    localStorage.setItem("esport_tickets", JSON.stringify([]));
  }
}

// Fungsi mengambil & menyimpan data tim ke LocalStorage
function getTeams() {
  return JSON.parse(localStorage.getItem("esport_teams")) || [];
}

function saveTeams(teams) {
  localStorage.setItem("esport_teams", JSON.stringify(teams));
}

// Render Kartu Divisi Game & Hitung Sisa Slot (Looping + Selection + DOM)
function renderGameDivisions() {

  const container = document.getElementById("gameCardsContainer");
  if (!container) return;

  const registeredTeams = getTeams();
  container.innerHTML = "";

  gameDivisions.forEach((division) => {
    const count = registeredTeams.filter(team => team.game === division.name).length;
    const remainingSlots = division.maxSlots - count;

    const slotText = remainingSlots > 0
      ? `Tersisa ${remainingSlots} / ${division.maxSlots} Slot`
      : "Slot Penuh";

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="division-thumb">
      <img src="${division.image}" alt="${division.name}">
      </div>
      <span class="badge">${division.genre}</span>
      <h3>${division.name}</h3>
      <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 0.4rem;">
        Jadwal Main (Awal Divisi Bergulir): ${division.date}
      </p>
      <div class="game-meta">
        <span>Prize: <strong>${division.prizePool}</strong></span>
        <span class="slot-badge">${slotText}</span>
      </div>
      <a href="register.html?game=${encodeURIComponent(division.name)}" class="btn btn-outline btn-block">
        Daftar Divisi Ini
      </a>
    `;
    container.appendChild(card);
  });
}

// Fungsi Countdown Timer ke Hari H Turnamen (12 Desember 2026)
function startCountdown() {
  const daysEl = document.getElementById("days");
  if (!daysEl) return;

  const targetDate = new Date("December 12, 2026 09:00:00").getTime();

  setInterval(() => {
    const now = new Date().getTime();
    const distance = targetDate - now;

    if (distance < 0) {
      document.getElementById("countdown").innerHTML = "<p>Turnamen Sedang Berlangsung!</p>";
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    document.getElementById("days").textContent = String(days).padStart(2, "0");
    document.getElementById("hours").textContent = String(hours).padStart(2, "0");
    document.getElementById("minutes").textContent = String(minutes).padStart(2, "0");
    document.getElementById("seconds").textContent = String(seconds).padStart(2, "0");
  }, 1000);
}

// Event Listener saat dokumen siap
document.addEventListener("DOMContentLoaded", () => {
  initStorage();
  renderGameDivisions();
  startCountdown();
  //initSchedulePage();
  initParticipantsPage();
  initRegisterPage();

  const menuToggle = document.getElementById("menuToggle");
  const navMenu = document.getElementById("navMenu");
  if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", () => {
      navMenu.classList.toggle("show");
    });
  }
});

// Data awal tim peserta 
const defaultTeams = [
  {
    id: "TM-001",
    teamName: "JAWA STRIKE",
    game: "Mobile Legends: Bang Bang",
    captain: "Raka Pratama",
    members: ["Raka (Jungler)", "Dimas (EXP)", "Fajar (Mid)", "Naufal (Gold)", "Gilang (Roam)"],
    contact: "081234567801",
    status: "Terverifikasi"
  },
  {
    id: "TM-002",
    teamName: "SUNDA LEGENDS",
    game: "Mobile Legends: Bang Bang",
    captain: "Ratu Aulia",
    members: ["Ratu (Jungler)", "Aulia (EXP)", "Nafasa (Mid)", "Nuri (Gold)", "Syawali (Roam)"],
    contact: "081234567802",
    status: "Terverifikasi"
  },
  {
    id: "TM-003",
    teamName: "NIAS WARRIORS",
    game: "Mobile Legends: Bang Bang",
    captain: "Yusuf Harefa",
    members: ["Yusuf (Jungler)", "Edo (EXP)", "Rendi (Mid)", "Bram (Gold)", "Oki (Roam)"],
    contact: "081234567803",
    status: "Terverifikasi"
  },
  {
    id: "TM-004",
    teamName: "LAMPUNG SAVAGE",
    game: "Mobile Legends: Bang Bang",
    captain: "Fikri Rahman",
    members: ["Fikri (Jungler)", "Bayu (EXP)", "Vino (Mid)", "Zaki (Gold)", "Ardi (Roam)"],
    contact: "081234567804",
    status: "Terverifikasi"
  },
  {
    id: "TM-005",
    teamName: "BATAK FURRY",
    game: "VALORANT",
    captain: "Kevin Sitompul",
    members: ["Kevin (Duelist)", "Andra (Controller)", "Reza (Initiator)", "Surya (Sentinel)", "Bima (Flex)"],
    contact: "081234567805",
    status: "Terverifikasi"
  },
  {
    id: "TM-006",
    teamName: "ACEH PRIME",
    game: "VALORANT",
    captain: "Farhan Maulida",
    members: ["Farhan (Duelist)", "Iqbal (Controller)", "Tegar (Initiator)", "Gilang (Sentinel)", "Rafi (Flex)"],
    contact: "081234567806",
    status: "Terverifikasi"
  },
  {
    id: "TM-007",
    teamName: "BALI VANGUARD",
    game: "PUBG Mobile",
    captain: "Bagas Putra",
    members: ["Bagas (IGL)", "Ilham (Fragger)", "Rizky (Support)", "Deni (Scout)"],
    contact: "081234567807",
    status: "Terverifikasi"
  },
  {
    id: "TM-008",
    teamName: "DAYAK LORDBORN",
    game: "Mobile Legends: Bang Bang",
    captain: "Beno Kalawa",
    members: ["Beno (Jungler)", "Dion (EXP)", "Rian (Mid)", "Yoga (Gold)", "Alif (Roam)"],
    contact: "081234567808",
    status: "Terverifikasi (Menunggu Jadwal)"
  },
  {
    id: "TM-009",
    teamName: "BUGIS IMMORTAL",
    game: "PUBG Mobile",
    captain: "Arif Daeng",
    members: ["Arif (IGL)", "Wahyu (Fragger)", "Feri (Support)", "Zul (Scout)"],
    contact: "081234567809",
    status: "Terverifikasi (Menunggu Jadwal)"
  },
  {
    id: "TM-010",
    teamName: "MINANG AEGIS",
    game: "VALORANT",
    captain: "Rudi Chaniago",
    members: ["Rudi (Duelist)", "Hendra (Controller)", "Fauzan (Initiator)", "Nanda (Sentinel)", "Rio (Flex)"],
    contact: "081234567810",
    status: "Terverifikasi (Menunggu Jadwal)"
  },
  {
    id: "TM-011",
    teamName: "TORAJA ASCENDANT",
    game: "Mobile Legends: Bang Bang",
    captain: "Samuel Pong",
    members: ["Samuel (Jungler)", "Yohan (EXP)", "Kevin (Mid)", "Asep (Gold)", "Reza (Roam)"],
    contact: "081234567811",
    status: "Terverifikasi (Menunggu Jadwal)"
  },
  {
    id: "TM-012",
    teamName: "BANJAR OVERLORD",
    game: "PUBG Mobile",
    captain: "M. Rizki",
    members: ["Rizki (IGL)", "Aulia (Fragger)", "Reza (Support)", "Dwi (Scout)"],
    contact: "081234567812",
    status: "Terverifikasi"
  },
  {
    id: "TM-013",
    teamName: "SASAK MYTHIC",
    game: "Mobile Legends: Bang Bang",
    captain: "Lalu Hamzan",
    members: ["Hamzan (Jungler)", "Rofi (EXP)", "Bagus (Mid)", "Eka (Gold)", "Tono (Roam)"],
    contact: "081234567813",
    status: "Terverifikasi"
  },
  {
    id: "TM-014",
    teamName: "MINAHASA VALKYRIE",
    game: "VALORANT",
    captain: "Christian Rorimpandey",
    members: ["Christian (Duelist)", "Jovanka (Controller)", "Reynaldi (Initiator)", "Marco (Sentinel)", "Joel (Flex)"],
    contact: "081234567814",
    status: "Terverifikasi"
  },
  {
    id: "TM-015",
    teamName: "BANTEN GLORY",
    game: "PUBG Mobile",
    captain: "Tubagus Raka",
    members: ["Raka (IGL)", "Diki (Fragger)", "Saeful (Support)", "Hadi (Scout)"],
    contact: "081234567815",
    status: "Terverifikasi"
  },
  {
    id: "TM-016",
    teamName: "BETAWI META",
    game: "Mobile Legends: Bang Bang",
    captain: "Bang Madun",
    members: ["Madun (Jungler)", "Ucok (EXP)", "Rama (Mid)", "Budi (Gold)", "Aji (Roam)"],
    contact: "081234567816",
    status: "Terverifikasi"
  }
];

function renderParticipants(teamsList) {
  const container = document.getElementById("participantsContainer");
  const summaryEl = document.getElementById("teamCountSummary");
  if (!container) return;

  container.innerHTML = "";

  if (summaryEl) {
    summaryEl.textContent = `Total Tim: ${teamsList.length}`;
  }

  if (teamsList.length === 0) {
    container.innerHTML = `
      <div class="card" style="grid-column: 1 / -1; text-align: center;">
        <p style="color: var(--text-muted);">Tim yang kamu cari tidak ditemukan.</p>
      </div>
    `;
    return;
  }

  teamsList.forEach((team) => {
    const memberItems = team.members
      .map((member, idx) => `<li>${idx + 1}. ${member}</li>`)
      .join("");

    const card = document.createElement("article");
    card.className = "card participant-card";
    card.innerHTML = `
      <div class="team-header-row">
        <span class="badge">${team.game}</span>
        <span class="team-id">${team.id}</span>
      </div>
      <h3 class="team-name">${team.teamName}</h3>
      <p class="team-info">Kapten: <strong>${team.captain}</strong></p>
      <p class="team-info">Status: <strong style="color: var(--secondary);">${team.status}</strong></p>
      <button type="button" class="btn btn-outline btn-sm toggle-roster-btn">Lihat Roster</button>
      <div class="roster-panel">
        <strong style="color: var(--primary);">Daftar Anggota (${team.members.length}):</strong>
        <ul class="roster-list">${memberItems}</ul>
      </div>
    `;
    container.appendChild(card);
  });
}

function initParticipantsPage() {
  const container = document.getElementById("participantsContainer");
  if (!container) return;

  const allTeams = getTeams();
  renderParticipants(allTeams);

  if (window.jQuery) {
    $("#searchTeamInput").on("keyup", function () {
      const keyword = $(this).val().toLowerCase().trim();

      const filtered = allTeams.filter((team) => {
        const matchName = team.teamName.toLowerCase().includes(keyword);
        const matchCaptain = team.captain.toLowerCase().includes(keyword);
        const matchGame = team.game.toLowerCase().includes(keyword);
        return matchName || matchCaptain || matchGame;
      });

      renderParticipants(filtered);
    });

    $(container).on("click", ".toggle-roster-btn", function () {
      const panel = $(this).siblings(".roster-panel");
      panel.slideToggle(200);
    });
  }
}

const TICKET_STORAGE_KEY = "esport_tickets";

function getTickets() {
  return JSON.parse(localStorage.getItem(TICKET_STORAGE_KEY)) || [];
}

function saveTickets(tickets) {
  localStorage.setItem(TICKET_STORAGE_KEY, JSON.stringify(tickets));
}

function formatRupiah(amount) {
  return "Rp " + Number(amount).toLocaleString("id-ID");
}

function showRegisterFeedback(message, type = "success") {
  const box = $("#regFeedback");
  if (!box.length) return;

  box
    .removeClass("feedback-success feedback-error")
    .addClass(type === "error" ? "feedback-error" : "feedback-success")
    .html(message)
    .slideDown(180);
}

//JavaScript Function
function renderTeamHistory() {
  const listEl = document.getElementById("teamHistoryList");
  if (!listEl) return;

  const allTeams = getTeams();
  const newlyRegistered = allTeams.slice(defaultTeams.length);

  if (newlyRegistered.length === 0) {
    listEl.innerHTML = `<p class="empty-note">Belum ada tim baru yang didaftarkan di perangkat ini.</p>`;
    return;
  }

  listEl.innerHTML = newlyRegistered
    .slice()
    .reverse()
    .map(
      (tm) => `
      <div class="ticket-item">
        <div>
          <strong>${tm.id}</strong> • ${tm.teamName} (${tm.game} — Kapten: ${tm.captain})
        </div>
        <strong style="color: var(--secondary);">${formatRupiah(tm.registrationFee || 500000)}</strong>
      </div>
    `
    )
    .join("");
}

function renderTicketHistory() {
  const listEl = document.getElementById("ticketHistoryList");
  if (!listEl) return;

  const tickets = getTickets();
  if (tickets.length === 0) {
    listEl.innerHTML = `<p class="empty-note">Belum ada tiket yang dipesan.</p>`;
    return;
  }

  listEl.innerHTML = tickets
    .slice()
    .reverse()
    .map(
      (t) => `
      <div class="ticket-item">
        <div>
          <strong>${t.code}</strong> • ${t.buyerName} (${t.ticketType} x${t.qty})
        </div>
        <strong style="color: var(--secondary);">${formatRupiah(t.total)}</strong>
      </div>
    `
    )
    .join("");
}

const MAX_MEMBERS_BY_GAME = {
  "Mobile Legends: Bang Bang": 5,
  "VALORANT": 5,
  "PUBG Mobile": 4
};

function parseRosterList(rawText) {
  return String(rawText || "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function refreshRosterCounter() {
  const gameSelect = document.getElementById("teamGameSelect");
  const membersInput = document.getElementById("membersInput");
  if (!gameSelect || !membersInput) return;

  const selectedGame = gameSelect.value.trim();
  const maxMembers = MAX_MEMBERS_BY_GAME[selectedGame];
  const currentMembers = parseRosterList(membersInput.value).length;

  let counterEl = document.getElementById("rosterRuleInfo");
  if (!counterEl) {
    counterEl = document.createElement("small");
    counterEl.id = "rosterRuleInfo";
    counterEl.style.display = "block";
    counterEl.style.marginTop = "0.3rem";
    counterEl.style.color = "var(--text-muted)";
    membersInput.insertAdjacentElement("afterend", counterEl);
  }

  if (!maxMembers) {
    counterEl.textContent =
      "Pilih divisi game terlebih dahulu (MLBB: 5 orang, VALORANT: 5 orang, PUBG Mobile: 4 orang).";
    return;
  }

  counterEl.textContent = `Ketentuan ${selectedGame}: tepat ${maxMembers} orang (terisi ${currentMembers}/${maxMembers}).`;
}

function initRegisterPage() {
  const teamForm = document.getElementById("teamRegisterForm");
  const ticketForm = document.getElementById("ticketOrderForm");
  if (!teamForm && !ticketForm) return;
  
  document.querySelectorAll(".reg-tab-btn").forEach((btn) => {
  btn.addEventListener("click", function () {
    const targetSelector = this.getAttribute("data-target");
    if (!targetSelector) return;

    document.querySelectorAll(".reg-tab-btn").forEach((b) => b.classList.remove("active"));
    this.classList.add("active");

    const feedbackEl = document.getElementById("regFeedback");
    if (feedbackEl) feedbackEl.style.display = "none";

    document.querySelectorAll(".reg-panel").forEach((panel) => {
      panel.style.display = "none";
    });

    const targetPanel = document.querySelector(targetSelector);
    if (targetPanel) {
      targetPanel.style.display = "block";
    }
  });
});

const gameSelectEl = document.getElementById("teamGameSelect");
const membersInputEl = document.getElementById("membersInput");

if (gameSelectEl) {
  gameSelectEl.addEventListener("change", () => {
    document.getElementById("errTeamGame").textContent = "";
    document.getElementById("errMembers").textContent = "";
    refreshRosterCounter();
  });
}

if (membersInputEl) {
  membersInputEl.addEventListener("input", () => {
    document.getElementById("errMembers").textContent = "";
    refreshRosterCounter();
  });
}

refreshRosterCounter();

  if (window.jQuery) {
    $(".reg-tab-btn").on("click", function () {
      const targetSelector = $(this).data("target");
      $(".reg-tab-btn").removeClass("active");
      $(this).addClass("active");
      $("#regFeedback").hide();

      $(".reg-panel").hide();
      $(targetSelector).fadeIn(180);
    });

    const updateTicketTotal = () => {
      const selectedOption = $("#ticketTypeSelect option:selected");
      const price = Number(selectedOption.data("price")) || 0;
      const qty = Math.max(1, parseInt($("#ticketQtyInput").val(), 10) || 1);
      $("#ticketTotalDisplay").text(formatRupiah(price * qty));
    };

    $("#ticketTypeSelect, #ticketQtyInput").on("change keyup", updateTicketTotal);

    // Baca parameter ?type=... dari URL (spectator, vip, atau team)
    const params = new URLSearchParams(window.location.search);
    const requestedType = (params.get("type") || "").toLowerCase();

    if (requestedType === "spectator" || requestedType === "vip") {
      $('.reg-tab-btn[data-target="#ticketFormPanel"]').trigger("click");

      //JavaScript
      const matchedOption = $(`#ticketTypeSelect option[data-type="${requestedType}"]`);
      if (matchedOption.length) {
        $("#ticketTypeSelect").val(matchedOption.val());
      } else if (requestedType === "spectator") {
        $("#ticketTypeSelect option").filter(function () {
          return $(this).text().toLowerCase().includes("reguler");
        }).first().prop("selected", true);
      } else if (requestedType === "vip") {
        $("#ticketTypeSelect option").filter(function () {
          return $(this).text().toLowerCase().includes("vip");
        }).first().prop("selected", true);
      }
    } else if (requestedType === "team") {
      $('.reg-tab-btn[data-target="#teamFormPanel"]').trigger("click");
    }

    // Baca parameter ?game=... dari URL untuk otomatis memilih Divisi Game
    const requestedGame = params.get("game");
    if (requestedGame) {
      const gameSelect = $("#teamGameSelect, #gameDivisionSelect, select[name='game'], select[name='division']").first();
      if (gameSelect.length) {
        const targetVal = requestedGame.trim().toLowerCase();
        const matchedGameOption = gameSelect.find("option").filter(function () {
          const optVal = ($(this).val() || "").trim().toLowerCase();
          const optText = ($(this).text() || "").trim().toLowerCase();
          return optVal === targetVal || optText === targetVal || optText.includes(targetVal);
        }).first();

        if (matchedGameOption.length) {
          gameSelect.val(matchedGameOption.val()).trigger("change");
        }
      }
    }

    updateTicketTotal();
  }

  renderTeamHistory();
  renderTicketHistory();

  if (teamForm) {
    teamForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const teamName = document.getElementById("teamNameInput").value.trim();
      const game = document.getElementById("teamGameSelect").value.trim();
      const captain = document.getElementById("captainInput").value.trim();
      const contact = document.getElementById("contactInput").value.trim();
      const rawMembers = document.getElementById("membersInput").value.trim();

      document.getElementById("errTeamName").textContent = "";
      document.getElementById("errTeamGame").textContent = "";
      document.getElementById("errCaptain").textContent = "";
      document.getElementById("errContact").textContent = "";
      document.getElementById("errMembers").textContent = "";

      let isValid = true;

      if (teamName.length < 3) {
        document.getElementById("errTeamName").textContent = "Nama tim minimal 3 karakter.";
        isValid = false;
      }
      if (!game) {
        document.getElementById("errTeamGame").textContent = "Pilih divisi game terlebih dahulu.";
        isValid = false;
      }
      if (captain.length < 3) {
        document.getElementById("errCaptain").textContent = "Nama kapten minimal 3 karakter.";
        isValid = false;
      }
      if (!/^[0-9]{10,15}$/.test(contact.replace(/[^0-9]/g, ""))) {
        document.getElementById("errContact").textContent = "Masukkan nomor kontak valid (10-15 digit).";
        isValid = false;
      }

      const members = parseRosterList(rawMembers);
const requiredCount = MAX_MEMBERS_BY_GAME[game];

if (!game) {
  document.getElementById("errMembers").textContent = "Pilih divisi game dulu sebelum mengisi roster.";
  isValid = false;
} else if (requiredCount && members.length !== requiredCount) {
  document.getElementById("errMembers").textContent =
    `Jumlah anggota tim ${game} harus tepat ${requiredCount} orang (saat ini terisi ${members.length} orang).`;
  isValid = false;
}

      const existingTeams = getTeams();
      const nextNumber = String(existingTeams.length + 1).padStart(3, "0");
      const TEAM_REG_FEE = 500000;

      const newTeam = {
        id: `TM-${nextNumber}`,
        teamName,
        game,
        captain,
        members,
        contact,
        registrationFee: TEAM_REG_FEE,
        status: "Terverifikasi"
      };

      existingTeams.push(newTeam);
      saveTeams(existingTeams);

      teamForm.reset();
      renderTeamHistory();
      showRegisterFeedback(
        `Tim <strong>${newTeam.teamName}</strong> (${newTeam.id}) berhasil terdaftar dengan biaya <strong>${formatRupiah(newTeam.registrationFee)}</strong> dan masuk ke <a href="participants.html" style="text-decoration: underline; color: inherit;">Daftar Peserta</a>.`
      );
    });
  }

  if (ticketForm) {
    ticketForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const buyerName = document.getElementById("buyerNameInput").value.trim();
      const buyerEmail = document.getElementById("buyerEmailInput").value.trim();
      const selectEl = document.getElementById("ticketTypeSelect");
      const ticketType = selectEl.value;
      const unitPrice = Number(selectEl.options[selectEl.selectedIndex].dataset.price) || 0;
      const qty = parseInt(document.getElementById("ticketQtyInput").value, 10);

      document.getElementById("errBuyerName").textContent = "";
      document.getElementById("errBuyerEmail").textContent = "";
      document.getElementById("errTicketQty").textContent = "";

      let isValid = true;

      if (buyerName.length < 3) {
        document.getElementById("errBuyerName").textContent = "Nama pembeli minimal 3 karakter.";
        isValid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
        document.getElementById("errBuyerEmail").textContent = "Format email belum valid.";
        isValid = false;
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
        document.getElementById("errTicketQty").textContent = "Jumlah tiket harus antara 1 sampai 10.";
        isValid = false;
      }

      if (!isValid) {
        showRegisterFeedback("Mohon lengkapi data pemesanan tiket dengan benar.", "error");
        return;
      }

      const tickets = getTickets();
      const newTicket = {
        code: `TKT-${String(tickets.length + 1).padStart(3, "0")}`,
        buyerName,
        buyerEmail,
        ticketType,
        qty,
        total: unitPrice * qty
      };

      tickets.push(newTicket);
      saveTickets(tickets);

      ticketForm.reset();
      if (window.jQuery) {
        $("#ticketQtyInput").val(1).trigger("change");
      }
      renderTicketHistory();
      showRegisterFeedback(
        `Tiket <strong>${newTicket.code}</strong> (${newTicket.qty}x ${newTicket.ticketType}) berhasil dipesan — Total <strong>${formatRupiah(newTicket.total)}</strong>.`
      );
    });
  }
}

(function syncActiveNavLink() {
  function applyActive() {
    const links = document.querySelectorAll(".navbar .nav-links a");
    if (!links.length) return;

    const currentPath = window.location.pathname.split("/").pop() || "index.html";

    links.forEach((link) => {
      link.classList.remove("active");
      link.removeAttribute("aria-current");
      link.style.color = "";
    });

    let matched = Array.from(links).find((link) => {
      const hrefFile = (link.getAttribute("href") || "").split("/").pop().split("?")[0];
      return hrefFile && hrefFile === currentPath;
    });

    if (!matched && currentPath === "") {
      matched = links[0];
    }

    if (matched) {
      matched.classList.add("active");
      matched.setAttribute("aria-current", "page");
      matched.style.color = "#ff69b4";
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyActive);
  } else {
    applyActive();
  }
})();