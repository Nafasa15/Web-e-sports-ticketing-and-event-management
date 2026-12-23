const SCHEDULE_CONFIG_KEY = "ratu_arena_tournament_config";
const TEAMS_STORAGE_KEY = "esport_teams";
const WINNERS_STORAGE_KEY_PREFIX = "ratu_arena_match_winners_";
const WINNERS_HUB_STORAGE_KEY = "ratu_arena_winners_hub_v1";

const COMMITTEE_PASSWORDS = [
  "RATUCANTIK",
  "ARENAADMIN",
  "PANITIA123"
];

const MAX_SLOTS_PER_DIVISION = 20;
const MATCHES_PER_DAY = 2; //Batas maksimal 2 pertandingan per hari per alur/divisi yang dijadwalkan
const DAILY_START_HOUR = 13; // Mulai pukul 13:00 WIB
const DAILY_END_HOUR = 20;   // Batas akhir jam operasional harian 20:00 WIB
const MATCH_DURATION_MINUTES = 90; // Durasi 1 match
const SECOND_MATCH_OFFSET_MINUTES = 150; // Match ke-2 mulai 15:30 WIB
const HIDE_FINISHED_DAYS = 7;      // Sembunyikan match Selesai setelah 7 hari
const PUBG_LOBBY_SIZE = 5;         // 5 tim dalam 1 lobby (20 tim = 4 lobby)

const DIVISION_LIST = [
  "Mobile Legends: Bang Bang",
  "VALORANT",
  "PUBG Mobile"
];

let isCommitteeUnlocked = false;
let currentGameFilter = "ALL";
let currentStatusFilter = "ALL";

function readTournamentConfig() {
  try {
    const raw = localStorage.getItem(SCHEDULE_CONFIG_KEY);
    if (raw) {
      const cfg = JSON.parse(raw);
      if (cfg && typeof cfg === "object") {
        return {
          eventId: cfg.eventId || "RATU-ARENA-2026-S1",
          startDate: cfg.startDate || null,
          hideFinishedDays: Number(cfg.hideFinishedDays ?? HIDE_FINISHED_DAYS)
        };
      }
    }
  } catch (err) {
    console.error("Gagal membaca konfigurasi turnamen:", err);
  }

  return {
    eventId: "RATU-ARENA-2026-S1",
    startDate: null,
    hideFinishedDays: HIDE_FINISHED_DAYS
  };
}

function readStoredTeams() {
  try {
    const raw = localStorage.getItem(TEAMS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Gagal membaca data tim:", err);
    return [];
  }
}

function getSavedWinners(eventId = readTournamentConfig().eventId) {
  try {
    const raw = localStorage.getItem(WINNERS_STORAGE_KEY_PREFIX + eventId);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (err) {
    console.error("Gagal membaca data pemenang:", err);
    return {};
  }
}

function saveWinnerForMatch(eventId, winnerKey, winnerTeamName) {
  const current = getSavedWinners(eventId);
  if (winnerTeamName) {
    current[winnerKey] = winnerTeamName;
  } else {
    delete current[winnerKey];
  }
  localStorage.setItem(WINNERS_STORAGE_KEY_PREFIX + eventId, JSON.stringify(current));
}

function resetTournamentProgress(eventId) {
  localStorage.removeItem(WINNERS_STORAGE_KEY_PREFIX + eventId);
  localStorage.removeItem(`ratu_arena_schedule_state_${eventId}`);
  localStorage.removeItem(WINNERS_HUB_STORAGE_KEY);
}

function verifyCommitteePassword(inputPass) {
  const clean = String(inputPass || "").trim();
  return COMMITTEE_PASSWORDS.includes(clean);
}

function hasTournamentStarted(allMatches, now = new Date()) {
  if (!Array.isArray(allMatches) || allMatches.length === 0) return false;
  return allMatches.some((m) => now >= m.startTime || m.status === "LIVE" || m.status === "Selesai");
}

function getBaseStartDateWIB(config = readTournamentConfig(), now = new Date()) {
  if (config && config.startDate) {
    const parsed = new Date(`${config.startDate}T13:00:00+07:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), DAILY_START_HOUR, 0, 0);
}

function computeMatchStatus(startTime, endTime, now = new Date()) {
  if (now < startTime) return "Akan Datang";
  if (now >= startTime && now < endTime) return "LIVE";
  return "Selesai";
}

function isExpiredFinishedMatch(match, now, hideFinishedDays) {
  if (match.status !== "Selesai") return false;
  const maxAgeMs = hideFinishedDays * 24 * 60 * 60 * 1000;
  return now.getTime() - match.endTime.getTime() > maxAgeMs;
}

function formatScheduleWIB(dateObj) {
  const datePart = dateObj.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta"
  });
  const timePart = dateObj.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta"
  });
  return `${datePart} • ${timePart} WIB`;
}

function normalizeTeamDivision(team) {
  return (team.division || team.game || team.gameDivision || "").trim();
}

function getTeamDisplayName(team, fallbackIndex) {
  return (team.teamName || team.name || team.namaTim || `Tim ${fallbackIndex}`).trim();
}

function getSlotDateTime(baseStart, sessionIndex) {
  let startTime = new Date(baseStart.getTime());
  const dayOffset = Math.floor(sessionIndex / MATCHES_PER_DAY);
  const isSecondMatch = sessionIndex % MATCHES_PER_DAY === 1;

  startTime.setDate(startTime.getDate() + dayOffset);
  if (isSecondMatch) {
    startTime.setMinutes(startTime.getMinutes() + SECOND_MATCH_OFFSET_MINUTES);
  }

  let endTime = new Date(startTime.getTime() + MATCH_DURATION_MINUTES * 60 * 1000);

  // Jika melebihi batas jam tutup harian (20:00 WIB), geser ke pukul 13:00 WIB hari berikutnya
  const endHourWIB = Number(
    endTime.toLocaleTimeString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jakarta" })
  );
  if (endHourWIB > DAILY_END_HOUR || (endHourWIB === DAILY_END_HOUR && endTime.getMinutes() > 0)) {
    startTime = new Date(startTime.getFullYear(), startTime.getMonth(), startTime.getDate() + 1, DAILY_START_HOUR, 0, 0);
    endTime = new Date(startTime.getTime() + MATCH_DURATION_MINUTES * 60 * 1000);
  }

  return { startTime, endTime };
}

function getDivisionShortCode(divisionName) {
  const lower = divisionName.toLowerCase();
  if (lower.includes("legends")) return "MLBB";
  if (lower.includes("valorant")) return "VAL";
  if (lower.includes("pubg")) return "PUBG";
  return divisionName.slice(0, 4).toUpperCase();
}

function getDivisionCategoryKey(divisionName) {
  const lower = divisionName.toLowerCase();
  if (lower.includes("legends")) return "MLBB";
  if (lower.includes("valorant")) return "VALORANT";
  if (lower.includes("pubg")) return "PUBG";
  return divisionName.toUpperCase();
}

/**
 * Menyimpan data pemenang (menunggu jadwal lanjutan, riwayat ronde, dan juara)
 * agar bisa dibaca oleh halaman pemenang (winners.html).
 */
function syncWinnersHubForDivision(divisionName, payload) {
  const catKey = getDivisionCategoryKey(divisionName);
  let hub = {};
  try {
    hub = JSON.parse(localStorage.getItem(WINNERS_HUB_STORAGE_KEY) || "{}");
  } catch (_) {
    hub = {};
  }

  hub[catKey] = {
    division: divisionName,
    category: catKey,
    updatedAt: new Date().toISOString(),
    champion: payload.champion || null,
    waitingWinners: payload.waitingWinners || [],
    history: payload.history || []
  };

  localStorage.setItem(WINNERS_HUB_STORAGE_KEY, JSON.stringify(hub));
}

/**
 * Membangun jadwal MLBB / VALORANT:
 * - Ronde 1 (20 tim -> 10 match) -> tiap pemenang masuk antrean menunggu jadwal
 * - Ronde 2 (10 pemenang -> 5 match) -> tiap pemenang masuk antrean menunggu jadwal
 * - Ronde Beruntun 5 Tim (menyaring 4 tim: duel 1v1 berantai, pemenang masuk antrean, yang kalah lawan tim berikutnya)
 * - Semifinal (4 tim -> 2 match) -> 2 pemenang masuk antrean menunggu jadwal
 * - Grand Final (2 pemenang -> 1 match) -> 1 Juara menetap sampai reset
 */
function buildDuoDivisionSchedule(divisionName, divisionTeams, baseStart, config, now) {
  const winners = getSavedWinners(config.eventId);
  const shortCode = getDivisionShortCode(divisionName);
  const matches = [];
  const waitingWinners = [];
  const history = [];
  let matchCounter = 0;

  // 1. Ronde 1: 20 tim -> 10 match
  const r1Matches = [];
  for (let i = 0; i + 1 < divisionTeams.length; i += 2) {
    const code = `R1-M${String(matchCounter + 1).padStart(2, "0")}`;
    const { startTime, endTime } = getSlotDateTime(baseStart, matchCounter);
    const status = computeMatchStatus(startTime, endTime, now);
    const winnerKey = `${shortCode}-${code}`;
    const savedWin = winners[winnerKey] || null;
    const teamA = getTeamDisplayName(divisionTeams[i], i + 1);
    const teamB = getTeamDisplayName(divisionTeams[i + 1], i + 2);
    const validWinner = savedWin === teamA || savedWin === teamB ? savedWin : null;

    const item = {
      key: winnerKey,
      code,
      division: divisionName,
      formatType: "duo",
      stage: "Ronde 1 (20 Tim)",
      roundNumber: 1,
      teamA,
      teamB,
      winner: validWinner,
      loser: validWinner ? (validWinner === teamA ? teamB : teamA) : null,
      startTime,
      endTime,
      scheduleText: formatScheduleWIB(startTime),
      status
    };

    r1Matches.push(item);
    matches.push(item);
    matchCounter++;

    if (validWinner) {
      history.push({
        team: validWinner,
        stageLabel: "Ronde 1 (20 Tim)",
        roundNumber: 1,
        note: "Menunggu jadwal lanjutan Ronde 2 (10 pemenang)"
      });
    }
  }

  const r1Winners = r1Matches.map((m) => m.winner).filter(Boolean);
  const r1DoneAll = r1Matches.length === 10 && r1Winners.length === 10;

  if (!r1DoneAll && r1Winners.length > 0) {
    r1Winners.forEach((team) => {
      waitingWinners.push({
        team,
        stageLabel: "Ronde 1 (20 Tim)",
        roundNumber: 1,
        statusText: "Menunggu Jadwal Lanjutan",
        note: `Menunggu ${10 - r1Winners.length} pemenang Ronde 1 lagi untuk masuk jadwal Ronde 2 (10 tim).`
      });
    });
  }

  // 2. Ronde 2: 10 tim pemenang -> 5 match
  let r2Winners = [];
  let r2DoneAll = false;
  if (r1DoneAll) {
    const r2Matches = [];
    for (let i = 0; i + 1 < r1Winners.length; i += 2) {
      const idxInRound = i / 2 + 1;
      const code = `R2-M${String(idxInRound).padStart(2, "0")}`;
      const { startTime, endTime } = getSlotDateTime(baseStart, matchCounter);
      const status = computeMatchStatus(startTime, endTime, now);
      const winnerKey = `${shortCode}-${code}`;
      const savedWin = winners[winnerKey] || null;
      const teamA = r1Winners[i];
      const teamB = r1Winners[i + 1];
      const validWinner = savedWin === teamA || savedWin === teamB ? savedWin : null;

      const item = {
        key: winnerKey,
        code,
        division: divisionName,
        formatType: "duo",
        stage: "Ronde 2 (10 Tim)",
        roundNumber: 2,
        teamA,
        teamB,
        winner: validWinner,
        loser: validWinner ? (validWinner === teamA ? teamB : teamA) : null,
        startTime,
        endTime,
        scheduleText: formatScheduleWIB(startTime),
        status
      };

      r2Matches.push(item);
      matches.push(item);
      matchCounter++;

      if (validWinner) {
        history.push({
          team: validWinner,
          stageLabel: "Ronde 2 (10 Tim)",
          roundNumber: 2,
          note: "Menunggu jadwal lanjutan Ronde Beruntun 5 Tim"
        });
      }
    }

    r2Winners = r2Matches.map((m) => m.winner).filter(Boolean);
    r2DoneAll = r2Matches.length === 5 && r2Winners.length === 5;

    if (!r2DoneAll && r2Winners.length > 0) {
      r2Winners.forEach((team) => {
        waitingWinners.push({
          team,
          stageLabel: "Ronde 2 (10 Tim)",
          roundNumber: 2,
          statusText: "Menunggu Jadwal Lanjutan",
          note: `Menunggu ${5 - r2Winners.length} pemenang Ronde 2 lagi untuk masuk Ronde Beruntun 5 Tim.`
        });
      });
    }
  }

  // 3. Ronde Beruntun 5 Tim: menyaring 4 tim tanpa bye
  // Duel 1: Tim 1 vs Tim 2 -> pemenang masuk 4 besar; yang kalah lawan Tim 3, dst.
  const chainQualified = [];
  let chainDoneAll = false;
  if (r2DoneAll) {
    let currentChallengerIdx = 2; // Tim ke-3 (indeks 2)
    let pendingLoser = null;
    let step = 1;

    while (chainQualified.length < 4 && step <= 4) {
      const teamA = step === 1 ? r2Winners[0] : pendingLoser;
      const teamB = step === 1 ? r2Winners[1] : r2Winners[currentChallengerIdx];
      if (!teamA || !teamB) break;

      const code = `C5-D${step}`;
      const { startTime, endTime } = getSlotDateTime(baseStart, matchCounter);
      const status = computeMatchStatus(startTime, endTime, now);
      const winnerKey = `${shortCode}-${code}`;
      const savedWin = winners[winnerKey] || null;
      const validWinner = savedWin === teamA || savedWin === teamB ? savedWin : null;

      const item = {
        key: winnerKey,
        code,
        division: divisionName,
        formatType: "duo",
        stage: `Ronde Beruntun 5 Tim (Duel ${step}/4)`,
        roundNumber: 3,
        teamA,
        teamB,
        winner: validWinner,
        loser: validWinner ? (validWinner === teamA ? teamB : teamA) : null,
        startTime,
        endTime,
        scheduleText: formatScheduleWIB(startTime),
        status
      };

      matches.push(item);
      matchCounter++;

      if (!validWinner) {
        break;
      }

      chainQualified.push(validWinner);
      history.push({
        team: validWinner,
        stageLabel: `Ronde Beruntun 5 Tim (Duel ${step}/4)`,
        roundNumber: 3,
        note: "Menunggu jadwal lanjutan menuju 4 Besar / Semifinal"
      });

      pendingLoser = validWinner === teamA ? teamB : teamA;
      currentChallengerIdx++;
      step++;
    }

    chainDoneAll = chainQualified.length === 4;

    if (!chainDoneAll && chainQualified.length > 0) {
      chainQualified.forEach((team) => {
        waitingWinners.push({
          team,
          stageLabel: "Ronde Beruntun 5 Tim",
          roundNumber: 3,
          statusText: "Menunggu Jadwal Lanjutan",
          note: `Lolos sementara (${chainQualified.length}/4 tim), menunggu ronde beruntun selesai untuk masuk Semifinal.`
        });
      });
    }
  }

  // 4. Semifinal: 4 tim pemenang -> 2 match
  let semiWinners = [];
  let semiDoneAll = false;
  if (chainDoneAll) {
    const semiMatches = [];
    for (let i = 0; i < 2; i++) {
      const code = `SF-M0${i + 1}`;
      const { startTime, endTime } = getSlotDateTime(baseStart, matchCounter);
      const status = computeMatchStatus(startTime, endTime, now);
      const winnerKey = `${shortCode}-${code}`;
      const savedWin = winners[winnerKey] || null;
      const teamA = chainQualified[i * 2];
      const teamB = chainQualified[i * 2 + 1];
      const validWinner = savedWin === teamA || savedWin === teamB ? savedWin : null;

      const item = {
        key: winnerKey,
        code,
        division: divisionName,
        formatType: "duo",
        stage: "Semifinal (4 Tim)",
        roundNumber: 4,
        teamA,
        teamB,
        winner: validWinner,
        loser: validWinner ? (validWinner === teamA ? teamB : teamA) : null,
        startTime,
        endTime,
        scheduleText: formatScheduleWIB(startTime),
        status
      };

      semiMatches.push(item);
      matches.push(item);
      matchCounter++;

      if (validWinner) {
        history.push({
          team: validWinner,
          stageLabel: "Semifinal (4 Tim)",
          roundNumber: 4,
          note: "Menunggu jadwal lanjutan Grand Final"
        });
      }
    }

    semiWinners = semiMatches.map((m) => m.winner).filter(Boolean);
    semiDoneAll = semiMatches.length === 2 && semiWinners.length === 2;

    if (!semiDoneAll && semiWinners.length > 0) {
      semiWinners.forEach((team) => {
        waitingWinners.push({
          team,
          stageLabel: "Semifinal (4 Tim)",
          roundNumber: 4,
          statusText: "Menunggu Jadwal Lanjutan",
          note: `Menunggu ${2 - semiWinners.length} pemenang semifinal lagi untuk masuk Grand Final.`
        });
      });
    }
  }

  // 5. Grand Final: 2 pemenang semifinal -> 1 Juara
  let champion = null;
  if (semiDoneAll) {
    const code = "GF-01";
    const { startTime, endTime } = getSlotDateTime(baseStart, matchCounter);
    const status = computeMatchStatus(startTime, endTime, now);
    const winnerKey = `${shortCode}-${code}`;
    const savedWin = winners[winnerKey] || null;
    const teamA = semiWinners[0];
    const teamB = semiWinners[1];
    const validWinner = savedWin === teamA || savedWin === teamB ? savedWin : null;

    matches.push({
      key: winnerKey,
      code,
      division: divisionName,
      formatType: "duo",
      stage: "Grand Final",
      roundNumber: 5,
      teamA,
      teamB,
      winner: validWinner,
      loser: validWinner ? (validWinner === teamA ? teamB : teamA) : null,
      startTime,
      endTime,
      scheduleText: formatScheduleWIB(startTime),
      status
    });

    if (validWinner) {
      champion = validWinner;
      history.push({
        team: validWinner,
        stageLabel: "Juara Utama",
        roundNumber: 5,
        note: "Juara bertahan di halaman pemenang sampai tombol Reset ditekan panitia"
      });
    }
  }

  const waitingTeam =
    divisionTeams.length % 2 === 1
      ? getTeamDisplayName(divisionTeams[divisionTeams.length - 1], divisionTeams.length)
      : null;

  const waitingMessage = waitingTeam
    ? `${waitingTeam} dalam antrean menunggu tim lawan berikutnya (${divisionTeams.length}/${MAX_SLOTS_PER_DIVISION} tim).`
    : null;

  const isTournamentFinished = Boolean(champion);

  syncWinnersHubForDivision(divisionName, {
    champion,
    waitingWinners: champion ? [] : waitingWinners,
    history
  });

  return {
    division: divisionName,
    registeredCount: divisionTeams.length,
    maxSlots: MAX_SLOTS_PER_DIVISION,
    matches,
    champion,
    waitingWinners,
    waitingTeam,
    waitingMessage,
    isTournamentFinished
  };
}

/**
 * Membangun jadwal PUBG Mobile:
 * - 4 ronde masing-masing 5 tim (total 20 tim) -> tiap pemenang ronde masuk antrean menunggu jadwal
 * - Begitu 4 pemenang ronde terkumpul -> masuk Grand Final (4 tim) -> 1 Juara menetap sampai reset
 */
function buildPubgDivisionSchedule(divisionName, divisionTeams, baseStart, config, now) {
  const winners = getSavedWinners(config.eventId);
  const matches = [];
  const waitingWinners = [];
  const history = [];
  let sessionIndex = 0;

  const totalLobbies = Math.ceil(divisionTeams.length / PUBG_LOBBY_SIZE);
  const lobbyMatches = [];

  for (let l = 0; l < totalLobbies; l++) {
    const squadGroup = divisionTeams.slice(l * PUBG_LOBBY_SIZE, (l + 1) * PUBG_LOBBY_SIZE);
    if (squadGroup.length < 2) continue;

    const code = `L-${String(l + 1).padStart(2, "0")}`;
    const key = `PUBG-${code}`;
    const { startTime, endTime } = getSlotDateTime(baseStart, sessionIndex);
    const status = computeMatchStatus(startTime, endTime, now);
    const teamNames = squadGroup.map((t, idx) =>
      getTeamDisplayName(t, l * PUBG_LOBBY_SIZE + idx + 1)
    );
    const savedWin = winners[key] || null;
    const validWinner = teamNames.includes(savedWin) ? savedWin : null;

    const lobbyItem = {
      key,
      code,
      division: divisionName,
      formatType: "pubg_lobby",
      stage: `Ronde ${l + 1} (${teamNames.length} Tim)`,
      roundNumber: l + 1,
      leadTeam: teamNames[0],
      otherTeams: teamNames.slice(1),
      allTeams: teamNames,
      winner: validWinner,
      startTime,
      endTime,
      scheduleText: formatScheduleWIB(startTime),
      status
    };

    lobbyMatches.push(lobbyItem);
    matches.push(lobbyItem);
    sessionIndex++;

    if (validWinner) {
      history.push({
        team: validWinner,
        stageLabel: `Ronde ${l + 1} (${teamNames.length} Tim)`,
        roundNumber: l + 1,
        note: "Menunggu jadwal lanjutan Grand Final (4 pemenang ronde)"
      });
    }
  }

  const roundWinners = lobbyMatches.map((m) => m.winner).filter(Boolean);
  let champion = null;

  if (lobbyMatches.length >= 4 && roundWinners.length === 4) {
    const key = "PUBG-FINAL";
    const { startTime, endTime } = getSlotDateTime(baseStart, sessionIndex);
    const status = computeMatchStatus(startTime, endTime, now);
    const savedFinalWin = winners[key] || null;
    const validFinalWinner = roundWinners.includes(savedFinalWin) ? savedFinalWin : null;

    matches.push({
      key,
      code: "FINAL",
      division: divisionName,
      formatType: "pubg_lobby",
      stage: `Grand Final (${roundWinners.length} Pemenang Ronde)`,
      roundNumber: 5,
      leadTeam: roundWinners[0],
      otherTeams: roundWinners.slice(1),
      allTeams: roundWinners,
      winner: validFinalWinner,
      startTime,
      endTime,
      scheduleText: formatScheduleWIB(startTime),
      status
    });

    if (validFinalWinner) {
      champion = validFinalWinner;
      history.push({
        team: validFinalWinner,
        stageLabel: "Juara Utama PUBG",
        roundNumber: 5,
        note: "Juara bertahan di halaman pemenang sampai tombol Reset ditekan panitia"
      });
    }
  } else if (roundWinners.length > 0) {
    roundWinners.forEach((team, idx) => {
      waitingWinners.push({
        team,
        stageLabel: `Ronde ${idx + 1} (5 Tim)`,
        roundNumber: idx + 1,
        statusText: "Menunggu Jadwal Lanjutan",
        note: `Menunggu ${4 - roundWinners.length} pemenang ronde lagi untuk masuk jadwal Grand Final (4 tim).`
      });
    });
  }

  const remainderInLobby = divisionTeams.length % PUBG_LOBBY_SIZE;
  const missingForFullLobby =
    remainderInLobby > 0 ? PUBG_LOBBY_SIZE - remainderInLobby : 0;

  const waitingTeam =
    divisionTeams.length > 0 && remainderInLobby > 0
      ? getTeamDisplayName(divisionTeams[divisionTeams.length - 1], divisionTeams.length)
      : null;

  const waitingMessage =
    divisionTeams.length > 0 && missingForFullLobby > 0
      ? `Sedang menunggu ${missingForFullLobby} tim lagi untuk melengkapi 1 ronde penuh (5 tim; saat ini ${divisionTeams.length}/${MAX_SLOTS_PER_DIVISION} tim terdaftar).`
      : null;

  const isTournamentFinished = Boolean(champion);

  syncWinnersHubForDivision(divisionName, {
    champion,
    waitingWinners: champion ? [] : waitingWinners,
    history
  });

  return {
    division: divisionName,
    registeredCount: divisionTeams.length,
    maxSlots: MAX_SLOTS_PER_DIVISION,
    matches,
    champion,
    waitingWinners,
    waitingTeam,
    waitingMessage,
    isTournamentFinished
  };
}

function buildDivisionSchedule(divisionName, config = readTournamentConfig(), now = new Date()) {
  const divisionTeams = readStoredTeams()
    .filter((team) => normalizeTeamDivision(team).toLowerCase() === divisionName.toLowerCase())
    .slice(0, MAX_SLOTS_PER_DIVISION);

  const baseStart = getBaseStartDateWIB(config, now);

  if (divisionName.toLowerCase().includes("pubg")) {
    return buildPubgDivisionSchedule(divisionName, divisionTeams, baseStart, config, now);
  }

  return buildDuoDivisionSchedule(divisionName, divisionTeams, baseStart, config, now);
}

function getAllDynamicMatches() {
  const now = new Date();
  const config = readTournamentConfig();
  const allMatches = [];
  const divisionMeta = {};

  DIVISION_LIST.forEach((divName) => {
    const result = buildDivisionSchedule(divName, config, now);
    divisionMeta[divName] = result;
    allMatches.push(...result.matches);
  });

  allMatches.sort((a, b) => a.startTime - b.startTime);
  return { allMatches, divisionMeta, config, now };
}

function getStatusMeta(status) {
  if (status === "LIVE") {
    return { label: "LIVE", className: "status-live badge-live is-live" };
  }
  if (status === "Selesai") {
    return { label: "Selesai", className: "status-done badge-done is-done" };
  }
  return { label: "Akan Datang", className: "status-upcoming badge-upcoming is-upcoming" };
}

function findScheduleContainer() {
  return (
    document.getElementById("scheduleContainer") ||
    document.getElementById("scheduleList") ||
    document.getElementById("matchesContainer") ||
    document.getElementById("jadwalContainer") ||
    document.querySelector(".schedule-grid") ||
    document.querySelector(".matches-grid") ||
    document.querySelector(".jadwal-grid")
  );
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildMatchTeamsMarkup(match, index) {
  if (match.formatType === "pubg_lobby") {
    const othersCount = match.otherTeams.length;
    const panelId = `pubg-teams-${match.key}-${index}`;
    const listItemsHtml = match.allTeams
      .map(
        (teamName, idx) =>
          `<li><strong>#${idx + 1}</strong> ${escapeHtml(teamName)}${
            match.winner === teamName ? " <em>(Pemenang)</em>" : ""
          }</li>`
      )
      .join("");

    return `
      <div class="match-teams pubg-match-teams">
        <div class="team-box">${escapeHtml(match.leadTeam)}</div>
        <div class="vs-label">VS</div>
        <button
          type="button"
          class="team-box pubg-others-btn"
          data-target-panel="${escapeHtml(panelId)}"
          aria-expanded="false"
          style="cursor: pointer;"
        >${othersCount} tim lainnya ▾</button>
      </div>
      <div id="${escapeHtml(panelId)}" class="pubg-teams-dropdown" style="display: none; margin-top: 0.65rem; padding: 0.7rem 0.85rem; border-radius: 10px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.12);">
        <div style="font-size: 0.85rem; opacity: 0.85; margin-bottom: 0.35rem;">Daftar Tim di ${escapeHtml(match.stage)} (${match.allTeams.length} Tim):</div>
        <ul style="margin: 0; padding-left: 1.15rem; display: grid; gap: 0.25rem;">
          ${listItemsHtml}
        </ul>
      </div>
    `;
  }

  return `
    <div class="match-teams">
      <div class="team-box">${escapeHtml(match.teamA)}</div>
      <div class="vs-label">VS</div>
      <div class="team-box">${escapeHtml(match.teamB)}</div>
    </div>
  `;
}

function applyCommitteeModalStyle(panel) {
  if (!panel) return;
  panel.style.display = "block";
  panel.style.position = "relative";
  panel.style.top = "auto";
  panel.style.right = "auto";
  panel.style.left = "auto";
  panel.style.maxWidth = "100%";
  panel.style.margin = "0 0 1.25rem 0";
  panel.style.zIndex = "auto";
  panel.style.boxShadow = "none";
}

window.openCommitteeModal = function openCommitteeModal() {
  const panel = document.getElementById("committeeControlPanel");
  if (!panel) return;
  isCommitteeModalOpen = !isCommitteeModalOpen;
  applyCommitteeModalStyle(panel);
};

function renderCommitteePanel(container, allMatches, config, now) {
  let panel = document.getElementById("committeeControlPanel");
  if (!panel) {
    panel = document.createElement("section");
    panel.id = "committeeControlPanel";
    panel.className = "card committee-panel";
    panel.style.gridColumn = "1 / -1";
    panel.style.marginBottom = "1rem";
    container.before(panel);
  }

  applyCommitteeModalStyle(panel);
  const started = hasTournamentStarted(allMatches, now) || Object.keys(getSavedWinners(config.eventId)).length > 0;

  if (!isCommitteeUnlocked) {
    panel.innerHTML = `
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem;">
        <div>
          <h3 style="margin: 0 0 0.25rem;">Mode Panitia & Pengaturan Pemenang</h3>
          <p style="margin: 0; font-size: 0.9rem; color: var(--text-muted);">
            Masukkan salah satu sandi panitia untuk memilih pemenang pertandingan${started ? " atau mereset pertandingan." : "."}
          </p>
        </div>
        <form id="committeeLoginForm" style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
          <input
            type="password"
            id="committeePassInput"
            class="form-control"
            placeholder="Masukkan sandi panitia"
            style="min-width: 200px;"
            required
          >
          <button type="submit" class="btn btn-primary btn-sm">Masuk Panitia</button>
        </form>
      </div>
      <small id="committeeAuthMsg" class="error-text" style="display: block; margin-top: 0.4rem;"></small>
    `;

    const loginForm = document.getElementById("committeeLoginForm");
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const passVal = document.getElementById("committeePassInput").value;
      const msgEl = document.getElementById("committeeAuthMsg");

      if (verifyCommitteePassword(passVal)) {
        isCommitteeUnlocked = true;
        renderDynamicSchedule(currentGameFilter, currentStatusFilter);
      } else {
        msgEl.textContent = "Sandi panitia salah. Gunakan salah satu dari 3 sandi yang terdaftar.";
      }
    });
    return;
  }

  const matchOptionsHtml = allMatches
    .map((m) => {
      const candidates =
        m.formatType === "pubg_lobby"
          ? m.allTeams
          : [m.teamA, m.teamB].filter((t) => t && !t.startsWith("Pemenang "));

      const options = candidates
        .map((team) => {
          const selected = m.winner === team ? "selected" : "";
          return `<option value="${escapeHtml(team)}" ${selected}>${escapeHtml(team)}</option>`;
        })
        .join("");

      return `
        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.5rem; padding: 0.55rem 0.75rem; border-radius: 8px; background: rgba(255,255,255,0.03);">
          <div style="font-size: 0.9rem;">
            <strong>${escapeHtml(m.code)}</strong> • ${escapeHtml(m.division)} — <em>${escapeHtml(m.stage)}</em>
          </div>
          <select
            class="form-control committee-winner-select"
            data-winner-key="${escapeHtml(m.key)}"
            style="max-width: 240px;"
          >
            <option value="">-- Pilih Pemenang --</option>
            ${options}
          </select>
        </div>
      `;
    })
    .join("");

  const resetSectionHtml = started
    ? `
      <div style="margin-top: 1rem; padding-top: 0.9rem; border-top: 1px solid rgba(255,255,255,0.1); display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem;">
        <div>
          <strong style="color: var(--primary);">Reset Pertandingan & Pemenang</strong>
          <p style="margin: 0.15rem 0 0; font-size: 0.85rem; color: var(--text-muted);">
            Reset dan mulai pertandingan baru? Masukkan salah satu sandi panitia untuk konfirmasi.
          </p>
        </div>
        <button type="button" id="openResetMatchBtn" class="btn btn-outline btn-sm">
          Reset / Mulai Pertandingan Baru
        </button>
      </div>
      <div id="resetConfirmBox" style="display: none; margin-top: 0.75rem; padding: 0.75rem; border-radius: 8px; background: rgba(255,70,120,0.08); border: 1px solid rgba(255,70,120,0.35);">
        <p style="margin: 0 0 0.5rem; font-size: 0.88rem;">
          Konfirmasi reset untuk <strong>${escapeHtml(config.eventId)}</strong> — masukkan sandi panitia:
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center;">
          <input
            type="password"
            id="resetPasswordInput"
            class="form-control"
            placeholder="Masukkan sandi panitia"
            style="max-width: 220px;"
          >
          <button type="button" id="confirmResetMatchBtn" class="btn btn-primary btn-sm">
            Ya, Mulai Pertandingan Baru
          </button>
          <button type="button" id="cancelResetMatchBtn" class="btn btn-outline btn-sm">
            Batal
          </button>
        </div>
        <small id="resetErrorMsg" class="error-text" style="display: block; margin-top: 0.35rem;"></small>
      </div>
    `
    : "";

  panel.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem; flex-wrap: wrap;">
      <div>
        <h3 style="margin: 0;">Panel Panitia (${escapeHtml(config.eventId)})</h3>
        <small style="color: var(--text-muted);">Pemenang masuk ke halaman Pemenang untuk menunggu jadwal lanjutan & otomatis menyusun babak berikutnya.</small>
      </div>
      <button type="button" id="lockCommitteeBtn" class="btn btn-outline btn-sm">Kunci Panel</button>
    </div>
    <div style="display: grid; gap: 0.5rem; max-height: 320px; overflow-y: auto;">
      ${matchOptionsHtml || `<p style="color: var(--text-muted); margin: 0;">Belum ada pertandingan yang terbentuk dari data tim.</p>`}
    </div>
    ${resetSectionHtml}
  `;

  panel.querySelectorAll(".committee-winner-select").forEach((sel) => {
    sel.addEventListener("change", () => {
      const key = sel.getAttribute("data-winner-key");
      saveWinnerForMatch(config.eventId, key, sel.value);
      renderDynamicSchedule(currentGameFilter, currentStatusFilter);
    });
  });

  const lockBtn = document.getElementById("lockCommitteeBtn");
  if (lockBtn) {
    lockBtn.addEventListener("click", () => {
      isCommitteeUnlocked = false;
      renderDynamicSchedule(currentGameFilter, currentStatusFilter);
    });
  }

  const openResetBtn = document.getElementById("openResetMatchBtn");
  if (openResetBtn) {
    openResetBtn.addEventListener("click", () => {
      document.getElementById("resetConfirmBox").style.display = "block";
      document.getElementById("resetPasswordInput").focus();
    });
  }

  const cancelResetBtn = document.getElementById("cancelResetMatchBtn");
  if (cancelResetBtn) {
    cancelResetBtn.addEventListener("click", () => {
      document.getElementById("resetConfirmBox").style.display = "none";
      document.getElementById("resetErrorMsg").textContent = "";
    });
  }

  const confirmResetBtn = document.getElementById("confirmResetMatchBtn");
  if (confirmResetBtn) {
    confirmResetBtn.addEventListener("click", () => {
      const inputPass = document.getElementById("resetPasswordInput").value;
      const errEl = document.getElementById("resetErrorMsg");

      if (!verifyCommitteePassword(inputPass)) {
        errEl.textContent = "Sandi salah! Reset pertandingan dibatalkan.";
        return;
      }

      resetTournamentProgress(config.eventId);
      renderDynamicSchedule(currentGameFilter, currentStatusFilter);
    });
  }
}

function renderDynamicSchedule(selectedGame = currentGameFilter, selectedStatus = currentStatusFilter) {
  currentGameFilter = selectedGame;
  currentStatusFilter = selectedStatus;

  const container = findScheduleContainer();
  if (!container) return;

  const { allMatches, divisionMeta, config, now } = getAllDynamicMatches();
  renderCommitteePanel(container, allMatches, config, now);

  const visibleMatches = allMatches.filter(
    (m) => !isExpiredFinishedMatch(m, now, config.hideFinishedDays)
  );

  const filtered = visibleMatches.filter((m) => {
    const g = selectedGame.toLowerCase();
    const matchGame =
      selectedGame === "ALL" ||
      selectedGame === "Semua Game" ||
      m.division.toLowerCase() === g ||
      (g === "mlbb" && m.division.toLowerCase().includes("legends")) ||
      (g === "valorant" && m.division.toLowerCase().includes("valorant")) ||
      (g === "pubg mobile" && m.division.toLowerCase().includes("pubg"));

    const s = selectedStatus.toLowerCase();
    const matchStatus =
      selectedStatus === "ALL" ||
      selectedStatus === "Semua Status" ||
      m.status.toLowerCase() === s;

    return matchGame && matchStatus;
  });

  container.innerHTML = "";

  const activeDivisions =
    selectedGame === "ALL" || selectedGame === "Semua Game"
      ? DIVISION_LIST
      : DIVISION_LIST.filter(
          (d) =>
            d.toLowerCase().includes(selectedGame.toLowerCase()) ||
            (selectedGame.toLowerCase() === "mlbb" && d.toLowerCase().includes("legends"))
        );

  const notes = [];
  activeDivisions.forEach((div) => {
    const meta = divisionMeta[div];
    if (!meta) return;
    if (meta.waitingMessage) {
      notes.push(`<strong>${escapeHtml(div)}:</strong> ${escapeHtml(meta.waitingMessage)}`);
    }
    if (meta.champion) {
      notes.push(
        `<strong>${escapeHtml(div)}:</strong> Juara ditetapkan: <strong>${escapeHtml(
          meta.champion
        )}</strong> (menetap di halaman Pemenang sampai tombol Reset ditekan).`
      );
    }
  });

  if (notes.length > 0) {
    const infoBox = document.createElement("div");
    infoBox.className = "schedule-info-banner";
    infoBox.style.gridColumn = "1 / -1";
    infoBox.innerHTML = notes.map((n) => `<p style="margin: 0.25rem 0;">${n}</p>`).join("");
    container.appendChild(infoBox);
  }

  if (filtered.length === 0) {
    const emptyBox = document.createElement("div");
    emptyBox.className = "empty-schedule";
    emptyBox.style.gridColumn = "1 / -1";
    emptyBox.textContent = "Belum ada jadwal pertandingan yang cocok dengan filter saat ini.";
    container.appendChild(emptyBox);
    if (window.$) $(container).hide().fadeIn(250);
    return;
  }

  filtered.forEach((match, idx) => {
    const statusInfo = getStatusMeta(match.status);
    const card = document.createElement("article");
    card.className = "match-card";
    const winnerLine = match.winner
      ? `<p class="match-winner" style="margin: 0.35rem 0 0; font-size: 0.88rem;">🏆 Pemenang: <strong>${escapeHtml(
          match.winner
        )}</strong></p>`
      : "";

    card.innerHTML = `
      <div class="match-top">
        <span class="badge">${escapeHtml(match.division)}</span>
        <span class="status-badge ${statusInfo.className}">${statusInfo.label}</span>
      </div>
      <p class="match-stage">${escapeHtml(match.stage)} • ${escapeHtml(match.code)}</p>
      ${buildMatchTeamsMarkup(match, idx)}
      ${winnerLine}
      <div class="match-footer">
        <span>🕒 ${escapeHtml(match.scheduleText)}</span>
        <span>📍 Stage Utama</span>
      </div>
    `;
    container.appendChild(card);
  });

  if (window.$) {
    $(container).hide().fadeIn(250);
  }
}

function initDynamicSchedulePage() {
  const container = findScheduleContainer();
  if (!container) return;

  container.addEventListener("click", (event) => {
    const trigger = event.target.closest(".pubg-others-btn");
    if (!trigger) return;

    const targetId = trigger.getAttribute("data-target-panel");
    const panel = targetId ? document.getElementById(targetId) : null;
    if (!panel) return;

    const isOpen = panel.style.display !== "none";
    panel.style.display = isOpen ? "none" : "block";
    trigger.setAttribute("aria-expanded", String(!isOpen));
  });

    const gameButtons = Array.from(
    document.querySelectorAll("[data-game], .filter-game-btn, .game-filter")
  );

  function syncGameButtons(activeBtn) {
    gameButtons.forEach((b) => {
      const isActive = b === activeBtn;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });
  }

  gameButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentGameFilter = (btn.dataset.game || btn.textContent || "ALL").trim();
      syncGameButtons(btn);
      renderDynamicSchedule(currentGameFilter, currentStatusFilter);
    });
  });

  // Sinkronkan tombol aktif saat pertama kali halaman dimuat
  const initialActiveBtn =
    gameButtons.find((b) => b.classList.contains("active")) || gameButtons[0];
  if (initialActiveBtn) {
    syncGameButtons(initialActiveBtn);
  }


  const statusSelect =
    document.getElementById("statusFilter") ||
    document.querySelector("select.status-filter") ||
    document.querySelector("select");

  if (statusSelect) {
    statusSelect.addEventListener("change", () => {
      currentStatusFilter = statusSelect.value || "ALL";
      renderDynamicSchedule(currentGameFilter, currentStatusFilter);
    });
  }

  renderDynamicSchedule(currentGameFilter, currentStatusFilter);

  setInterval(() => {
    // Hindari me-render ulang penuh saat panel panitia sedang terbuka agar input sandi/dropdown tidak terganggu
    if (isCommitteeUnlocked) return;
    const resetBox = document.getElementById("resetConfirmBox");
    if (resetBox && resetBox.style.display !== "none") return;
    renderDynamicSchedule(currentGameFilter, currentStatusFilter);
  }, 30000);
}

document.addEventListener("DOMContentLoaded", initDynamicSchedulePage);
